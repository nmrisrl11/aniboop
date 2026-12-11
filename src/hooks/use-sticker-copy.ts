"use client";

import { trackAnalytics } from "@/lib/analytics";
import type { StickerPose, StickerRenderInput } from "@/lib/sticker-generator";
import { useCallback, useEffect, useRef, useState } from "react";

export type StickerCopyStatus = "idle" | "copying" | "copied" | "failed";

const RESET_DELAY_MS = 2000;

let lastAnnouncement = "";

function deduplicateAnnouncement(message: string): string {
	let next = message;
	if (next === lastAnnouncement) {
		next += "\u00A0";
	}
	lastAnnouncement = next;
	return next;
}

export function useStickerCopy() {
	const [status, setStatus] = useState<StickerCopyStatus>("idle");
	const [announcement, setAnnouncement] = useState("");
	const timerRef = useRef<number | undefined>(undefined);
	const mountedRef = useRef(true);
	const requestIdRef = useRef(0);

	const clearTimer = useCallback(() => {
		if (timerRef.current !== undefined) {
			window.clearTimeout(timerRef.current);
			timerRef.current = undefined;
		}
	}, []);

	const reset = useCallback(() => {
		requestIdRef.current++;
		clearTimer();
		if (!mountedRef.current) return;
		setStatus("idle");
		setAnnouncement("");
	}, [clearTimer]);

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
			clearTimer();
		};
	}, [clearTimer]);

	const scheduleReset = useCallback(() => {
		clearTimer();
		if (!mountedRef.current) return;
		timerRef.current = window.setTimeout(() => {
			if (!mountedRef.current) return;
			setStatus("idle");
			setAnnouncement("");
			timerRef.current = undefined;
		}, RESET_DELAY_MS);
	}, [clearTimer]);

	/**
	 * Copy a rendered sticker PNG to the clipboard.
	 * Creates the ClipboardItem synchronously inside the click handler with a lazy
	 * Promise<Blob> so both Safari user-gesture rules and code splitting are preserved.
	 */
	const copySticker = useCallback(
		async ({
			character,
			pose,
			cachedBlob,
			copiedLabel = "Sticker copied",
			failedLabel = "Copy failed",
		}: {
			character: StickerRenderInput;
			pose?: StickerPose;
			cachedBlob?: Blob | null;
			copiedLabel?: string;
			failedLabel?: string;
		}): Promise<boolean> => {
			const requestId = ++requestIdRef.current;
			clearTimer();
			if (mountedRef.current) {
				setStatus("copying");
			}

			const canWriteImage =
				typeof navigator !== "undefined" &&
				typeof navigator.clipboard?.write === "function" &&
				typeof ClipboardItem !== "undefined";

			try {
				if (!canWriteImage) {
					throw new Error("Clipboard image write unavailable");
				}

				const blobPromise: Promise<Blob> = cachedBlob
					? Promise.resolve(cachedBlob)
					: import("@/lib/sticker-generator").then((mod) =>
							mod.generateStickerBlob(character, {
								pose: pose ?? mod.DEFAULT_STICKER_POSE,
							}),
						);

				await navigator.clipboard.write([
					new ClipboardItem({
						"image/png": blobPromise,
					}),
				]);
				trackAnalytics({
					event: "aniboop_sticker_export",
					character_id: character.id,
					method: "copy",
				});

				if (!mountedRef.current || requestIdRef.current !== requestId) return true;
				setStatus("copied");
				setAnnouncement(deduplicateAnnouncement(copiedLabel));
				scheduleReset();
				return true;
			} catch {
				if (!mountedRef.current || requestIdRef.current !== requestId) return false;
				setStatus("failed");
				setAnnouncement(deduplicateAnnouncement(failedLabel));
				scheduleReset();
				return false;
			}
		},
		[clearTimer, scheduleReset],
	);

	return {
		status,
		announcement,
		copying: status === "copying",
		copied: status === "copied",
		failed: status === "failed",
		copySticker,
		reset,
	};
}
