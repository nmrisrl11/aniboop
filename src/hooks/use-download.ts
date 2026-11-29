"use client";

import type { SheetFormat } from "@/lib/assets";
import { useCallback, useRef, useState } from "react";

const BLOB_REVOKE_DELAY_MS = 5000;

export type DownloadOptions = {
	fallbackUrl?: string;
	format?: SheetFormat;
};

export type DownloadBatchItem = {
	url: string;
	filename: string;
	fallbackUrl?: string;
	format?: SheetFormat;
};

function triggerBlobDownload(blob: Blob, filename: string) {
	const blobUrl = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = blobUrl;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	// Defer revocation so mobile browsers (especially iOS Safari) can read the blob before cleanup.
	window.setTimeout(() => URL.revokeObjectURL(blobUrl), BLOB_REVOKE_DELAY_MS);
}

async function fetchValidBlob(url: string): Promise<Blob> {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Failed to fetch asset (${response.status})`);
	}
	return response.blob();
}

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const objectUrl = URL.createObjectURL(blob);
		const img = new Image();
		img.onload = () => {
			URL.revokeObjectURL(objectUrl);
			resolve(img);
		};
		img.onerror = () => {
			URL.revokeObjectURL(objectUrl);
			reject(new Error("Failed to decode image for PNG conversion"));
		};
		img.src = objectUrl;
	});
}

async function convertBlobToPng(blob: Blob): Promise<Blob> {
	const canvas = document.createElement("canvas");
	let bitmap: ImageBitmap | null = null;

	try {
		if (typeof createImageBitmap === "function") {
			bitmap = await createImageBitmap(blob);
			canvas.width = bitmap.width;
			canvas.height = bitmap.height;
		} else {
			const img = await loadImageElement(blob);
			canvas.width = img.naturalWidth;
			canvas.height = img.naturalHeight;
			const ctx = canvas.getContext("2d");
			if (!ctx) throw new Error("Canvas 2D context unavailable");
			ctx.imageSmoothingEnabled = false;
			ctx.drawImage(img, 0, 0);
		}

		if (bitmap) {
			const ctx = canvas.getContext("2d");
			if (!ctx) throw new Error("Canvas 2D context unavailable");
			ctx.imageSmoothingEnabled = false;
			ctx.drawImage(bitmap, 0, 0);
		}

		const pngBlob = await new Promise<Blob | null>((resolve) => {
			canvas.toBlob(resolve, "image/png");
		});
		if (!pngBlob) throw new Error("Canvas PNG encoding failed");
		return pngBlob;
	} finally {
		bitmap?.close();
		// Release canvas backing store immediately to prevent GPU/RAM retention.
		canvas.width = 0;
		canvas.height = 0;
	}
}

async function prepareDownloadPayload(
	blob: Blob,
	filename: string,
	format: SheetFormat = "webp",
): Promise<{ blob: Blob; filename: string }> {
	if (format !== "png") {
		return { blob, filename };
	}

	try {
		const pngBlob = await convertBlobToPng(blob);
		return { blob: pngBlob, filename };
	} catch {
		// Fall back to the original WebP blob if canvas PNG encoding fails.
		return { blob, filename: filename.replace(/\.png$/i, ".webp") };
	}
}

export function useDownload() {
	const [activeUrls, setActiveUrls] = useState<ReadonlySet<string>>(() => new Set());
	const inFlightRef = useRef<Set<string>>(new Set());

	const markDownloading = useCallback((url: string, active: boolean) => {
		if (active) {
			inFlightRef.current.add(url);
		} else {
			inFlightRef.current.delete(url);
		}
		setActiveUrls(new Set(inFlightRef.current));
	}, []);

	const isDownloading = useCallback((url: string) => activeUrls.has(url), [activeUrls]);

	const downloadFile = useCallback(
		async (url: string, filename: string, options?: DownloadOptions) => {
			if (inFlightRef.current.has(url)) return false;
			markDownloading(url, true);
			try {
				const rawBlob = await fetchValidBlob(url);
				const payload = await prepareDownloadPayload(rawBlob, filename, options?.format);
				triggerBlobDownload(payload.blob, payload.filename);
				return true;
			} catch {
				const fallbackUrl = options?.fallbackUrl;
				if (fallbackUrl && fallbackUrl !== url) {
					try {
						const fallbackBlob = await fetchValidBlob(fallbackUrl);
						const payload = await prepareDownloadPayload(fallbackBlob, filename, options?.format);
						triggerBlobDownload(payload.blob, payload.filename);
						return true;
					} catch {
						// Fall through to opening the URL directly.
					}
				}
				window.open(fallbackUrl || url, "_blank", "noopener,noreferrer");
				return false;
			} finally {
				markDownloading(url, false);
			}
		},
		[markDownloading],
	);

	const downloadText = useCallback((content: string, filename: string, mimeType = "text/plain") => {
		const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
		triggerBlobDownload(blob, filename);
	}, []);

	const downloadMultiple = useCallback(
		async (items: readonly DownloadBatchItem[]) => {
			for (let index = 0; index < items.length; index++) {
				const item = items[index];
				await downloadFile(item.url, item.filename, {
					fallbackUrl: item.fallbackUrl,
					format: item.format,
				});
				if (index < items.length - 1) {
					// Brief pause to prevent browser popup block on multiple downloads
					await new Promise((resolve) => window.setTimeout(resolve, 250));
				}
			}
		},
		[downloadFile],
	);

	return {
		downloadFile,
		downloadText,
		downloadMultiple,
		isDownloading,
		downloading: activeUrls.size > 0,
	};
}
