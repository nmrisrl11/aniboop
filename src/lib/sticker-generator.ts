import { getMascotAssetUrl, R2_ASSETS_ORIGIN } from "@/lib/assets";
import { REACTIONS, type Reaction } from "@/lib/mascot-sprites";

export type StickerPoseId = "neutral" | Reaction;

export type StickerPose = {
	id: StickerPoseId;
	label: string;
	sheet: "directions" | "reactions";
	cell: number;
};

export type AlphaBounds = {
	left: number;
	top: number;
	right: number;
	bottom: number;
};

export type StickerRenderInput = {
	id: string;
	v?: string;
	galleryDirections: string;
	reactions: string;
};

export type StickerRenderOptions = {
	pose: StickerPose;
	size?: number;
};

const REACTION_LABELS: Record<Reaction, string> = {
	blink: "Blink",
	heart: "Heart",
	sparkle: "Sparkle",
	surprised: "Surprised",
	wink: "Wink",
	bashful: "Bashful",
	sleepy: "Sleepy",
	dizzy: "Dizzy",
	delighted: "Delighted",
};

export const STICKER_POSES: readonly StickerPose[] = [
	{ id: "neutral", label: "Neutral", sheet: "directions", cell: 4 },
	...REACTIONS.map((reaction, index) => ({
		id: reaction,
		label: REACTION_LABELS[reaction],
		sheet: "reactions" as const,
		cell: index,
	})),
];

export const DEFAULT_STICKER_POSE: StickerPose = STICKER_POSES[0];

const STICKER_SIZE = 512;
const VISIBLE_ALPHA = 24;
const SHARPEN_AMOUNT = 0.32;
const STROKE_RATIO = 16 / 512;
const SHADOW_PAD_RATIO = 20 / 512;
const SHEET_CACHE_LIMIT = 4;
const BLOB_REVOKE_DELAY_MS = 5000;
const INF = 1e9;

type SheetSource = ImageBitmap | HTMLCanvasElement;

type CachedSheetEntry = {
	promise: Promise<SheetSource>;
	inUse: number;
	evicted: boolean;
};

const sheetCache = new Map<string, CachedSheetEntry>();

function disposeSheetSource(source: SheetSource) {
	if (typeof ImageBitmap !== "undefined" && source instanceof ImageBitmap) {
		source.close();
	} else if (typeof HTMLCanvasElement !== "undefined" && source instanceof HTMLCanvasElement) {
		source.width = 0;
		source.height = 0;
	}
}

function disposeEntryIfUnused(entry: CachedSheetEntry) {
	if (entry.evicted && entry.inUse <= 0) {
		void entry.promise.then(disposeSheetSource).catch(() => {});
	}
}

function evictOldestSheetIfNeeded() {
	while (sheetCache.size >= SHEET_CACHE_LIMIT) {
		const oldestKey = sheetCache.keys().next().value;
		if (!oldestKey) break;
		const oldest = sheetCache.get(oldestKey);
		sheetCache.delete(oldestKey);
		if (oldest) {
			oldest.evicted = true;
			disposeEntryIfUnused(oldest);
		}
	}
}

export function clearStickerSheetCache() {
	for (const entry of sheetCache.values()) {
		entry.evicted = true;
		disposeEntryIfUnused(entry);
	}
	sheetCache.clear();
}

function loadBitmapFromBlob(blob: Blob): Promise<SheetSource> {
	if (typeof createImageBitmap === "function") {
		return createImageBitmap(blob);
	}
	return new Promise((resolve, reject) => {
		const objectUrl = URL.createObjectURL(blob);
		const img = new Image();
		img.onload = () => {
			URL.revokeObjectURL(objectUrl);
			const canvas = document.createElement("canvas");
			canvas.width = img.naturalWidth;
			canvas.height = img.naturalHeight;
			const ctx = canvas.getContext("2d");
			if (!ctx) {
				canvas.width = 0;
				canvas.height = 0;
				reject(new Error("Canvas 2D context unavailable"));
				return;
			}
			ctx.drawImage(img, 0, 0);
			resolve(canvas);
		};
		img.onerror = () => {
			URL.revokeObjectURL(objectUrl);
			reject(new Error("Failed to decode sticker source sheet"));
		};
		img.src = objectUrl;
	});
}

async function fetchSheetBitmap(candidates: readonly string[]): Promise<SheetSource> {
	let lastError: unknown;
	const seen = new Set<string>();

	for (const target of candidates) {
		if (!target || seen.has(target)) continue;
		seen.add(target);
		try {
			const response = await fetch(target);
			if (!response.ok) {
				throw new Error(`Failed to fetch sheet (${response.status})`);
			}
			const blob = await response.blob();
			return await loadBitmapFromBlob(blob);
		} catch (error) {
			lastError = error;
		}
	}

	throw lastError ?? new Error("Failed to fetch sticker source sheet");
}

async function acquireCachedSheet(
	cacheKey: string,
	candidates: readonly string[],
): Promise<{ sheet: SheetSource; release: () => void }> {
	let entry = sheetCache.get(cacheKey);
	if (entry) {
		sheetCache.delete(cacheKey);
		sheetCache.set(cacheKey, entry);
	} else {
		evictOldestSheetIfNeeded();
		const created: CachedSheetEntry = {
			promise: fetchSheetBitmap(candidates),
			inUse: 0,
			evicted: false,
		};
		created.promise = created.promise.catch((error) => {
			if (sheetCache.get(cacheKey) === created) {
				sheetCache.delete(cacheKey);
			}
			throw error;
		});
		sheetCache.set(cacheKey, created);
		entry = created;
	}

	entry.inUse++;
	try {
		const sheet = await entry.promise;
		let released = false;
		return {
			sheet,
			release: () => {
				if (released) return;
				released = true;
				entry.inUse = Math.max(0, entry.inUse - 1);
				disposeEntryIfUnused(entry);
			},
		};
	} catch (error) {
		entry.inUse = Math.max(0, entry.inUse - 1);
		disposeEntryIfUnused(entry);
		throw error;
	}
}

/**
 * Find tight bounding box of pixels with alpha >= threshold.
 */
export function findAlphaBounds(
	alpha: Uint8ClampedArray,
	width: number,
	height: number,
	threshold = VISIBLE_ALPHA,
): AlphaBounds | null {
	let left = width;
	let top = height;
	let right = -1;
	let bottom = -1;

	for (let y = 0; y < height; y++) {
		const rowOffset = y * width;
		for (let x = 0; x < width; x++) {
			if (alpha[rowOffset + x] >= threshold) {
				if (x < left) left = x;
				if (x > right) right = x;
				if (y < top) top = y;
				if (y > bottom) bottom = y;
			}
		}
	}

	if (right < left || bottom < top) return null;
	return { left, top, right: right + 1, bottom: bottom + 1 };
}

/**
 * 1D squared Euclidean distance transform (Felzenszwalb & Huttenlocher, O(n)).
 */
function edt1d(f: Float32Array, d: Float32Array, v: Int32Array, z: Float32Array, length: number) {
	let k = 0;
	v[0] = 0;
	z[0] = -INF;
	z[1] = INF;

	for (let q = 1; q < length; q++) {
		let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
		while (k > 0 && s <= z[k]) {
			k--;
			s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
		}
		k++;
		v[k] = q;
		z[k] = s;
		z[k + 1] = INF;
	}

	k = 0;
	for (let q = 0; q < length; q++) {
		while (z[k + 1] < q) k++;
		const diff = q - v[k];
		d[q] = diff * diff + f[v[k]];
	}
}

/**
 * Exact 2D Euclidean distance transform to the nearest opaque pixel (alpha >= threshold).
 */
export function computeDistanceField(
	alpha: Uint8ClampedArray,
	width: number,
	height: number,
	threshold = VISIBLE_ALPHA,
): Float32Array {
	const grid = new Float32Array(width * height);
	for (let i = 0; i < grid.length; i++) {
		grid[i] = alpha[i] >= threshold ? 0 : INF;
	}

	const maxDim = Math.max(width, height);
	const f = new Float32Array(maxDim);
	const d = new Float32Array(maxDim);
	const v = new Int32Array(maxDim);
	const z = new Float32Array(maxDim + 1);

	for (let x = 0; x < width; x++) {
		for (let y = 0; y < height; y++) {
			f[y] = grid[y * width + x];
		}
		edt1d(f, d, v, z, height);
		for (let y = 0; y < height; y++) {
			grid[y * width + x] = d[y];
		}
	}

	for (let y = 0; y < height; y++) {
		const rowOffset = y * width;
		for (let x = 0; x < width; x++) {
			f[x] = grid[rowOffset + x];
		}
		edt1d(f, d, v, z, width);
		for (let x = 0; x < width; x++) {
			grid[rowOffset + x] = Math.sqrt(d[x]);
		}
	}

	return grid;
}

function extractAlphaChannel(imageData: ImageData): Uint8ClampedArray {
	const { data, width, height } = imageData;
	const alpha = new Uint8ClampedArray(width * height);
	for (let i = 0; i < alpha.length; i++) {
		alpha[i] = data[i * 4 + 3];
	}
	return alpha;
}

/**
 * Lightweight 3×3 unsharp mask on RGB channels to keep upscaled anime line art crisp
 * without introducing halos on transparent edges.
 */
function sharpenArtworkInPlace(imageData: ImageData, amount = SHARPEN_AMOUNT) {
	const { data, width, height } = imageData;
	const src = new Uint8ClampedArray(data);

	for (let y = 1; y < height - 1; y++) {
		const rowOffset = y * width;
		for (let x = 1; x < width - 1; x++) {
			const idx = (rowOffset + x) * 4;
			const alpha = src[idx + 3];
			if (alpha < VISIBLE_ALPHA) continue;

			const topIdx = idx - width * 4;
			const bottomIdx = idx + width * 4;
			const leftIdx = idx - 4;
			const rightIdx = idx + 4;

			if (
				src[topIdx + 3] < VISIBLE_ALPHA ||
				src[bottomIdx + 3] < VISIBLE_ALPHA ||
				src[leftIdx + 3] < VISIBLE_ALPHA ||
				src[rightIdx + 3] < VISIBLE_ALPHA
			) {
				continue;
			}

			for (let c = 0; c < 3; c++) {
				const center = src[idx + c];
				const avg =
					(src[topIdx + c] + src[bottomIdx + c] + src[leftIdx + c] + src[rightIdx + c]) * 0.25;
				const sharpened = center + (center - avg) * amount;
				data[idx + c] = sharpened < 0 ? 0 : sharpened > 255 ? 255 : Math.round(sharpened);
			}
		}
	}
}

export function getStickerFilename(characterId: string, poseId: StickerPoseId): string {
	return `${characterId}-${poseId}-sticker.png`;
}

/**
 * Render a die-cut AniBoop sticker PNG Blob client-side from the character's 1080×1080 sheet.
 */
export async function generateStickerBlob(
	character: StickerRenderInput,
	options: StickerRenderOptions,
): Promise<Blob> {
	const size = options.size ?? STICKER_SIZE;
	const strokeRadius = Math.max(4, Math.round(size * STROKE_RATIO));
	const shadowPad = Math.max(8, Math.round(size * SHADOW_PAD_RATIO));

	const fallbackUrl =
		options.pose.sheet === "directions" ? character.galleryDirections : character.reactions;
	const asset = getMascotAssetUrl({
		id: character.id,
		type: options.pose.sheet,
		quality: "1080",
		format: "webp",
		version: character.v,
		fallbackUrl,
	});
	const localMasterUrl = `/mascots/sheets/${character.id}-${options.pose.sheet}.webp${
		character.v ? `?v=${encodeURIComponent(character.v)}` : ""
	}`;
	const candidates = R2_ASSETS_ORIGIN
		? [asset.url, localMasterUrl, fallbackUrl]
		: [localMasterUrl, fallbackUrl];

	const { sheet, release } = await acquireCachedSheet(candidates[0], candidates);

	const tileCanvas = document.createElement("canvas");
	const artCanvas = document.createElement("canvas");
	const dieCutCanvas = document.createElement("canvas");
	const outCanvas = document.createElement("canvas");

	try {
		const cellSize = Math.floor(sheet.width / 3);
		const col = options.pose.cell % 3;
		const row = Math.floor(options.pose.cell / 3);

		tileCanvas.width = cellSize;
		tileCanvas.height = cellSize;
		const tileCtx = tileCanvas.getContext("2d", { willReadFrequently: true });
		if (!tileCtx) throw new Error("Canvas 2D context unavailable");

		tileCtx.drawImage(
			sheet,
			col * cellSize,
			row * cellSize,
			cellSize,
			cellSize,
			0,
			0,
			cellSize,
			cellSize,
		);

		const tileImageData = tileCtx.getImageData(0, 0, cellSize, cellSize);
		const tileAlpha = extractAlphaChannel(tileImageData);
		const bounds = findAlphaBounds(tileAlpha, cellSize, cellSize);
		if (!bounds) {
			throw new Error("Selected pose contains no visible artwork");
		}

		const srcWidth = bounds.right - bounds.left;
		const srcHeight = bounds.bottom - bounds.top;
		const safePadding = strokeRadius + shadowPad;
		const availableSize = size - safePadding * 2;
		const scale = Math.min(availableSize / srcWidth, availableSize / srcHeight);

		const drawWidth = Math.max(1, Math.round(srcWidth * scale));
		const drawHeight = Math.max(1, Math.round(srcHeight * scale));
		const drawX = Math.round((size - drawWidth) / 2);
		const drawY = Math.round((size - drawHeight) / 2);

		artCanvas.width = size;
		artCanvas.height = size;
		const artCtx = artCanvas.getContext("2d", { willReadFrequently: true });
		if (!artCtx) throw new Error("Canvas 2D context unavailable");
		artCtx.imageSmoothingEnabled = true;
		artCtx.imageSmoothingQuality = "high";
		artCtx.drawImage(
			tileCanvas,
			bounds.left,
			bounds.top,
			srcWidth,
			srcHeight,
			drawX,
			drawY,
			drawWidth,
			drawHeight,
		);

		const artImageData = artCtx.getImageData(0, 0, size, size);
		if (scale > 1.05) {
			sharpenArtworkInPlace(artImageData);
			artCtx.putImageData(artImageData, 0, 0);
		}
		const artAlpha = extractAlphaChannel(artImageData);
		const distances = computeDistanceField(artAlpha, size, size);

		// Build crisp solid-white die-cut silhouette via exact EDT
		dieCutCanvas.width = size;
		dieCutCanvas.height = size;
		const dieCutCtx = dieCutCanvas.getContext("2d");
		if (!dieCutCtx) throw new Error("Canvas 2D context unavailable");

		const dieCutData = dieCutCtx.createImageData(size, size);
		const outPixels = dieCutData.data;
		for (let i = 0; i < distances.length; i++) {
			const dist = distances[i];
			if (dist <= strokeRadius + 0.5) {
				const coverage = Math.min(1, Math.max(0, strokeRadius + 0.5 - dist));
				const px = i * 4;
				outPixels[px] = 255;
				outPixels[px + 1] = 255;
				outPixels[px + 2] = 255;
				outPixels[px + 3] = Math.round(coverage * 255);
			}
		}
		dieCutCtx.putImageData(dieCutData, 0, 0);

		// Final composition: soft outer drop shadow + clean white die-cut + sharp artwork
		outCanvas.width = size;
		outCanvas.height = size;
		const outCtx = outCanvas.getContext("2d");
		if (!outCtx) throw new Error("Canvas 2D context unavailable");

		outCtx.save();
		outCtx.shadowColor = "rgba(18, 12, 30, 0.18)";
		outCtx.shadowBlur = Math.round(size * (12 / 512));
		outCtx.shadowOffsetX = 0;
		outCtx.shadowOffsetY = Math.round(size * (4 / 512));
		outCtx.drawImage(dieCutCanvas, 0, 0);
		outCtx.restore();

		// Crisp white pass without shadow blur bleeding inward
		outCtx.drawImage(dieCutCanvas, 0, 0);

		// Composite character artwork on top
		outCtx.drawImage(artCanvas, 0, 0);

		const blob = await new Promise<Blob | null>((resolve) => {
			outCanvas.toBlob(resolve, "image/png");
		});
		if (!blob) throw new Error("Sticker PNG encoding failed");
		return blob;
	} finally {
		release();
		tileCanvas.width = 0;
		tileCanvas.height = 0;
		artCanvas.width = 0;
		artCanvas.height = 0;
		dieCutCanvas.width = 0;
		dieCutCanvas.height = 0;
		outCanvas.width = 0;
		outCanvas.height = 0;
	}
}

export function canCopyImageToClipboard(): boolean {
	return (
		typeof navigator !== "undefined" &&
		typeof navigator.clipboard?.write === "function" &&
		typeof ClipboardItem !== "undefined"
	);
}

/**
 * Safari-safe clipboard write: pass a Promise<Blob> directly inside ClipboardItem
 * synchronously inside the click handler so iOS Safari and macOS Safari preserve the user gesture.
 */
export async function copyStickerPngToClipboard(blobPromise: Promise<Blob>): Promise<void> {
	if (!canCopyImageToClipboard()) {
		throw new Error("Image clipboard copy is not supported in this browser");
	}
	await navigator.clipboard.write([
		new ClipboardItem({
			"image/png": blobPromise,
		}),
	]);
}

export function canShareStickerFile(): boolean {
	if (
		typeof navigator === "undefined" ||
		typeof navigator.share !== "function" ||
		typeof navigator.canShare !== "function" ||
		typeof File === "undefined"
	) {
		return false;
	}
	try {
		const probe = new File([new Uint8Array(1)], "sticker.png", { type: "image/png" });
		return navigator.canShare({ files: [probe] });
	} catch {
		return false;
	}
}

export async function shareStickerPng(
	blob: Blob,
	filename: string,
	characterName: string,
): Promise<boolean> {
	if (!canShareStickerFile()) return false;
	const file = new File([blob], filename, { type: "image/png" });
	try {
		await navigator.share({
			files: [file],
			title: `${characterName} sticker — AniBoop`,
		});
		return true;
	} catch (error) {
		if (error instanceof DOMException && error.name === "AbortError") {
			return true;
		}
		throw error;
	}
}

export function downloadStickerPng(blob: Blob, filename: string) {
	const blobUrl = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = blobUrl;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	window.setTimeout(() => URL.revokeObjectURL(blobUrl), BLOB_REVOKE_DELAY_MS);
}
