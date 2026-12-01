const MAX_HIGH_PRIORITY_CONCURRENT = 8;
const MAX_LOW_PRIORITY_CONCURRENT = 4;

export type DecodePriority = "high" | "low";

export type DecodeImageOptions = {
	priority?: DecodePriority;
	signal?: AbortSignal;
};

type QueuedDecode = {
	url: string;
	signal?: AbortSignal;
	resolve: (decoded: boolean) => void;
	onAbort?: () => void;
};

const decodedImages = new Set<string>();
const pendingImages = new Map<string, Promise<boolean>>();
const highPriorityQueue: QueuedDecode[] = [];
const lowPriorityQueue: QueuedDecode[] = [];
let activeHighPriority = 0;
let activeLowPriority = 0;

export function isImageDecoded(url: string) {
	return decodedImages.has(url);
}

function startDecode(url: string, priority: DecodePriority): Promise<boolean> {
	const existing = pendingImages.get(url);
	if (existing) return existing;

	const image = new Image();
	image.decoding = "async";
	if ("fetchPriority" in image) {
		image.fetchPriority = priority === "low" ? "low" : "auto";
	}
	image.src = url;

	const decoded = image
		.decode()
		.then(
			() => {
				decodedImages.add(url);
				return true;
			},
			() => false,
		)
		.finally(() => {
			pendingImages.delete(url);
		});

	pendingImages.set(url, decoded);
	return decoded;
}

function drainHighPriorityQueue() {
	while (activeHighPriority < MAX_HIGH_PRIORITY_CONCURRENT && highPriorityQueue.length > 0) {
		// Pop most recently queued items first so fast flings prioritize the destination viewport.
		const task = highPriorityQueue.pop();
		if (!task) break;
		if (task.signal && task.onAbort) {
			task.signal.removeEventListener("abort", task.onAbort);
		}
		if (task.signal?.aborted) {
			task.resolve(false);
			continue;
		}
		if (decodedImages.has(task.url)) {
			task.resolve(true);
			continue;
		}

		activeHighPriority += 1;
		void startDecode(task.url, "high")
			.then(task.resolve)
			.finally(() => {
				activeHighPriority -= 1;
				drainHighPriorityQueue();
			});
	}
}

function drainLowPriorityQueue() {
	while (activeLowPriority < MAX_LOW_PRIORITY_CONCURRENT && lowPriorityQueue.length > 0) {
		const task = lowPriorityQueue.shift();
		if (!task) break;
		if (task.signal && task.onAbort) {
			task.signal.removeEventListener("abort", task.onAbort);
		}
		if (task.signal?.aborted) {
			task.resolve(false);
			continue;
		}
		if (decodedImages.has(task.url)) {
			task.resolve(true);
			continue;
		}

		activeLowPriority += 1;
		void startDecode(task.url, "low")
			.then(task.resolve)
			.finally(() => {
				activeLowPriority -= 1;
				drainLowPriorityQueue();
			});
	}
}

function enqueueDecode(
	queue: QueuedDecode[],
	drain: () => void,
	url: string,
	signal?: AbortSignal,
): Promise<boolean> {
	return new Promise<boolean>((resolve) => {
		const task: QueuedDecode = { url, signal, resolve };
		if (signal) {
			const onAbort = () => {
				const index = queue.indexOf(task);
				if (index !== -1) {
					queue.splice(index, 1);
					resolve(false);
				}
			};
			task.onAbort = onAbort;
			signal.addEventListener("abort", onAbort, { once: true });
		}
		queue.push(task);
		drain();
	});
}

export function decodeImage(url: string, options?: DecodeImageOptions): Promise<boolean> {
	const priority = options?.priority ?? "high";
	const signal = options?.signal;

	if (decodedImages.has(url)) return Promise.resolve(true);
	if (signal?.aborted) return Promise.resolve(false);

	const pending = pendingImages.get(url);
	if (pending) return pending;

	if (priority === "high") {
		if (activeHighPriority < MAX_HIGH_PRIORITY_CONCURRENT) {
			activeHighPriority += 1;
			return startDecode(url, "high").finally(() => {
				activeHighPriority -= 1;
				drainHighPriorityQueue();
			});
		}
		return enqueueDecode(highPriorityQueue, drainHighPriorityQueue, url, signal);
	}

	return enqueueDecode(lowPriorityQueue, drainLowPriorityQueue, url, signal);
}
