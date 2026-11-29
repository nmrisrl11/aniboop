import { useCallback, useSyncExternalStore } from "react";

export const BOOPDEX_STORAGE_KEY = "aniboop-boopdex";

export type BoopdexSnapshot = {
	totalBoops: number;
	boopedIds: ReadonlySet<string>;
};

const EMPTY_SET: ReadonlySet<string> = new Set();
const EMPTY_SNAPSHOT: BoopdexSnapshot = {
	totalBoops: 0,
	boopedIds: EMPTY_SET,
};

const boopdexListeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedSnapshot: BoopdexSnapshot = EMPTY_SNAPSHOT;

function parseBoopdex(raw: string | null): BoopdexSnapshot {
	if (!raw) return EMPTY_SNAPSHOT;
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object") return EMPTY_SNAPSHOT;

		const record = parsed as { totalBoops?: unknown; boopedIds?: unknown };
		const totalBoops =
			typeof record.totalBoops === "number" &&
			Number.isFinite(record.totalBoops) &&
			record.totalBoops > 0
				? Math.floor(record.totalBoops)
				: 0;

		const validIds = Array.isArray(record.boopedIds)
			? record.boopedIds.filter(
					(item): item is string => typeof item === "string" && item.length > 0,
				)
			: [];

		const boopedIds = validIds.length > 0 ? new Set(validIds) : EMPTY_SET;
		const normalizedTotal = Math.max(totalBoops, boopedIds.size);
		if (normalizedTotal === 0 && boopedIds.size === 0) return EMPTY_SNAPSHOT;

		return { totalBoops: normalizedTotal, boopedIds };
	} catch {
		return EMPTY_SNAPSHOT;
	}
}

function getBoopdexSnapshot(): BoopdexSnapshot {
	try {
		const raw = localStorage.getItem(BOOPDEX_STORAGE_KEY);
		if (raw === cachedRaw) return cachedSnapshot;
		cachedRaw = raw;
		cachedSnapshot = parseBoopdex(raw);
		return cachedSnapshot;
	} catch {
		return EMPTY_SNAPSHOT;
	}
}

function getServerBoopdexSnapshot(): BoopdexSnapshot {
	return EMPTY_SNAPSHOT;
}

function subscribeBoopdex(onStoreChange: () => void) {
	boopdexListeners.add(onStoreChange);

	const handleStorage = (event: StorageEvent) => {
		if (event.key === BOOPDEX_STORAGE_KEY) {
			onStoreChange();
		}
	};

	window.addEventListener("storage", handleStorage);

	return () => {
		boopdexListeners.delete(onStoreChange);
		window.removeEventListener("storage", handleStorage);
	};
}

function notifyBoopdexChange() {
	for (const listener of boopdexListeners) {
		listener();
	}
}

export function getBoopdexRank(
	boopedCount: number,
	totalCount: number,
	completedSeriesCount: number,
): string {
	if (boopedCount <= 0) return "Ready to boop";
	if (totalCount > 0 && boopedCount >= totalCount) return "Boopdex Complete";
	if (boopedCount >= 100) return "Boop Master";
	if (boopedCount >= 50) return "Boop Veteran";
	if (completedSeriesCount >= 1 || boopedCount >= 20) return "Series Sweeper";
	if (boopedCount >= 5) return "Boop Apprentice";
	return "First Boop";
}

export function useBoopdex() {
	const { totalBoops, boopedIds } = useSyncExternalStore(
		subscribeBoopdex,
		getBoopdexSnapshot,
		getServerBoopdexSnapshot,
	);

	const recordBoop = useCallback((id: string) => {
		if (!id) return;
		const current = getBoopdexSnapshot();
		const nextTotal = current.totalBoops + 1;
		const nextSet = current.boopedIds.has(id)
			? current.boopedIds
			: new Set([...current.boopedIds, id]);

		const serialized = JSON.stringify({
			totalBoops: nextTotal,
			boopedIds: [...nextSet],
		});

		cachedRaw = serialized;
		cachedSnapshot = { totalBoops: nextTotal, boopedIds: nextSet };

		try {
			localStorage.setItem(BOOPDEX_STORAGE_KEY, serialized);
		} catch {
			// Ignore localStorage write errors.
		}

		notifyBoopdexChange();
	}, []);

	const resetBoopdex = useCallback(() => {
		cachedRaw = null;
		cachedSnapshot = EMPTY_SNAPSHOT;

		try {
			localStorage.removeItem(BOOPDEX_STORAGE_KEY);
		} catch {
			// Ignore localStorage write errors.
		}

		notifyBoopdexChange();
	}, []);

	return { totalBoops, boopedIds, recordBoop, resetBoopdex };
}
