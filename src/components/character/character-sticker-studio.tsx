"use client";

import { Button } from "@/components/ui/button";
import { BloomImageLoader } from "@/components/ui/image-loader";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { GalleryCharacter } from "@/data/characters";
import { useStickerCopy } from "@/hooks/use-sticker-copy";
import { trackAnalytics } from "@/lib/analytics";
import { brand } from "@/lib/brand";
import { decodeImage, isImageDecoded } from "@/lib/image-decode";
import {
	canShareStickerFile,
	DEFAULT_STICKER_POSE,
	downloadStickerPng,
	generateStickerBlob,
	getStickerFilename,
	shareStickerPng,
	STICKER_POSES,
	type StickerPose,
} from "@/lib/sticker-generator";
import { cn } from "@/lib/utils";
import {
	CheckIcon,
	CopyIcon,
	DownloadIcon,
	LoaderCircleIcon,
	MoonIcon,
	Share2Icon,
	SunIcon,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { getSpriteStyle } from "./character-details-utils";

const copy = brand.characterDetails.stickers;

const COPY_ICON_CLASS =
	"absolute size-3.5 transition-[transform,opacity,filter] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";

type BackdropMode = "light" | "dark";

type StickerRenderState = {
	key: string;
	url: string | null;
	blob: Blob | null;
	error: boolean;
};

export function CharacterStickerStudio({ character }: { character: GalleryCharacter }) {
	const { id, name, v, galleryDirections, reactions } = character;
	const [pose, setPose] = useState<StickerPose>(DEFAULT_STICKER_POSE);
	const [backdrop, setBackdrop] = useState<BackdropMode>("dark");
	const [canShare] = useState(() => canShareStickerFile());
	const [sharing, setSharing] = useState(false);
	const [decodedPair, setDecodedPair] = useState<{
		directions: string | null;
		reactions: string | null;
	}>({ directions: null, reactions: null });
	const [renderState, setRenderState] = useState<StickerRenderState>({
		key: "",
		url: null,
		blob: null,
		error: false,
	});

	const {
		status: copyStatus,
		announcement: copyAnnouncement,
		copying,
		copied,
		failed: copyFailed,
		copySticker,
		reset: resetCopy,
	} = useStickerCopy();

	const poseLabelId = useId();
	const mountedRef = useRef(true);

	const renderKey = `${id}:${v ?? ""}:${pose.id}`;
	const rendering = renderState.key !== renderKey;
	const renderError = !rendering && renderState.error;
	const previewUrl = renderState.url;
	const renderedBlob = !rendering ? renderState.blob : null;
	const directionsReady =
		isImageDecoded(galleryDirections) || decodedPair.directions === galleryDirections;
	const reactionsReady = isImageDecoded(reactions) || decodedPair.reactions === reactions;

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);

	useEffect(() => {
		resetCopy();
	}, [id, pose.id, resetCopy]);

	// Decode compact gallery sheets so the 10-pose picker thumbnails appear cleanly
	useEffect(() => {
		let active = true;

		if (!isImageDecoded(galleryDirections)) {
			void decodeImage(galleryDirections).then((ok) => {
				if (active && ok) {
					setDecodedPair((prev) =>
						prev.directions === galleryDirections
							? prev
							: { ...prev, directions: galleryDirections },
					);
				}
			});
		}
		if (!isImageDecoded(reactions)) {
			void decodeImage(reactions).then((ok) => {
				if (active && ok) {
					setDecodedPair((prev) => (prev.reactions === reactions ? prev : { ...prev, reactions }));
				}
			});
		}

		return () => {
			active = false;
		};
	}, [galleryDirections, reactions]);

	// Render the selected sticker on demand
	useEffect(() => {
		let cancelled = false;

		void generateStickerBlob({ id, v, galleryDirections, reactions }, { pose })
			.then((blob) => {
				if (cancelled) return;
				const nextUrl = URL.createObjectURL(blob);
				setRenderState({ key: renderKey, url: nextUrl, blob, error: false });
			})
			.catch(() => {
				if (cancelled) return;
				setRenderState((prev) => ({ ...prev, key: renderKey, blob: null, error: true }));
			});

		return () => {
			cancelled = true;
		};
	}, [id, v, galleryDirections, reactions, pose, renderKey]);

	// Revoke each preview object URL only after React commits the next URL or unmounts
	useEffect(() => {
		if (!previewUrl) return;
		return () => {
			URL.revokeObjectURL(previewUrl);
		};
	}, [previewUrl]);

	const filename = getStickerFilename(id, pose.id);

	const handleCopy = () => {
		void copySticker({
			character: { id, v, galleryDirections, reactions },
			pose,
			cachedBlob: rendering ? null : renderedBlob,
			copiedLabel: copy.stickerCopied,
			failedLabel: copy.copyFailed,
		});
	};

	const handleShare = async () => {
		if (sharing) return;
		setSharing(true);
		const renderInput = { id, v, galleryDirections, reactions };
		let blob: Blob | null = !rendering && renderedBlob ? renderedBlob : null;
		try {
			blob ??= await generateStickerBlob(renderInput, { pose });
			if (await shareStickerPng(blob, filename, name)) {
				trackAnalytics({ event: "aniboop_sticker_export", character_id: id, method: "share" });
			}
		} catch {
			blob ??= await generateStickerBlob(renderInput, { pose }).catch(() => null);
			if (blob) {
				downloadStickerPng(blob, filename);
				trackAnalytics({ event: "aniboop_sticker_export", character_id: id, method: "download" });
			}
		} finally {
			if (mountedRef.current) {
				setSharing(false);
			}
		}
	};

	const handleSave = async () => {
		const blob =
			!rendering && renderedBlob
				? renderedBlob
				: await generateStickerBlob({ id, v, galleryDirections, reactions }, { pose }).catch(
						() => null,
					);
		if (blob) {
			downloadStickerPng(blob, filename);
			trackAnalytics({ event: "aniboop_sticker_export", character_id: id, method: "download" });
		}
	};

	return (
		<div className="flex flex-col gap-3.5">
			{/* Balanced Studio Grid: Live Stage + Expression Well */}
			<div className="grid gap-3.5 sm:grid-cols-[12.5rem_minmax(0,1fr)] sm:items-stretch">
				{/* Live Sticker Preview Stage */}
				<div
					className={cn(
						"relative flex aspect-square w-full max-w-52 items-center justify-center justify-self-center overflow-hidden rounded-2xl border border-border/70 p-4 shadow-xs transition-colors duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle sm:aspect-square sm:max-w-none squircle:rounded-[32px]",
						backdrop === "dark"
							? "bg-[#191526] bg-[radial-gradient(#2d2542_1px,transparent_1px)] bg-size-[14px_14px]"
							: "bg-[#f4f1fa] bg-[radial-gradient(#dfd7ee_1px,transparent_1px)] bg-size-[14px_14px]",
					)}
				>
					{/* Light / Dark chat backdrop toggle */}
					<Tooltip>
						<TooltipTrigger asChild>
							<button
								type="button"
								onClick={() => setBackdrop((prev) => (prev === "dark" ? "light" : "dark"))}
								aria-label={`${copy.backdropLabel}: ${backdrop === "dark" ? copy.backdropLight : copy.backdropDark}`}
								className={cn(
									"absolute top-2.5 right-2.5 z-10 flex size-7 cursor-pointer items-center justify-center rounded-lg border transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-ring active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-full",
									backdrop === "dark"
										? "border-white/15 bg-white/10 text-white/80 pointer-fine:hover:bg-white/20 pointer-fine:hover:text-white"
										: "border-[#241b35]/12 bg-white/85 text-[#241b35]/75 pointer-fine:hover:bg-white pointer-fine:hover:text-[#241b35]",
								)}
							>
								{backdrop === "dark" ? (
									<SunIcon className="size-3.5" aria-hidden="true" />
								) : (
									<MoonIcon className="size-3.5" aria-hidden="true" />
								)}
							</button>
						</TooltipTrigger>
						<TooltipContent side="top">
							{backdrop === "dark" ? copy.backdropLight : copy.backdropDark}
						</TooltipContent>
					</Tooltip>

					{!previewUrl && rendering && <BloomImageLoader className="size-24" />}

					{previewUrl && (
						/* Unoptimized <img> so iOS Safari users can also long-press to Copy or Add Sticker */
						<Image
							src={previewUrl}
							alt={`${name} ${pose.label.toLowerCase()} sticker`}
							width={512}
							height={512}
							unoptimized
							className={cn(
								"size-full object-contain transition-[transform,opacity,filter] duration-160 ease-[cubic-bezier(0.23,1,0.32,1)] select-none motion-reduce:scale-100 motion-reduce:blur-none motion-reduce:transition-opacity",
								rendering
									? "scale-[0.98] opacity-65 blur-[2px]"
									: "scale-100 opacity-100 blur-none",
							)}
						/>
					)}

					{renderError && !previewUrl && (
						<p className="px-3 text-center text-xs text-muted-foreground">{copy.renderError}</p>
					)}

					{/* Quiet format pill anchored inside the preview stage */}
					<span
						className={cn(
							"pointer-events-none absolute bottom-2.5 left-2.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium backdrop-blur-xs select-none",
							backdrop === "dark"
								? "border-white/10 bg-black/35 text-white/75"
								: "border-[#241b35]/12 bg-white/85 text-[#241b35]/75",
						)}
					>
						512 × 512 PNG
					</span>

					{rendering && previewUrl && (
						<span
							aria-hidden="true"
							className="pointer-events-none absolute right-2.5 bottom-2.5 flex size-6 items-center justify-center rounded-full bg-background/80 text-foreground shadow-xs backdrop-blur-xs"
						>
							<LoaderCircleIcon className="size-3.5 animate-spin motion-reduce:animate-none" />
						</span>
					)}
				</div>

				{/* Right column: Dedicated Expression Picker Well */}
				<div className="flex min-w-0 flex-col justify-between gap-2.5 rounded-2xl border border-border/70 bg-muted/30 p-3.5 corner-squircle squircle:rounded-[32px]">
					<div className="flex items-center justify-between gap-2 px-0.5">
						<span id={poseLabelId} className="text-xs font-semibold text-foreground">
							{copy.poseLabel}
						</span>
						<span className="rounded-full bg-background/80 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
							{pose.label}
						</span>
					</div>
					<div
						role="group"
						aria-labelledby={poseLabelId}
						className="grid flex-1 grid-cols-5 content-center gap-1.5"
					>
						{STICKER_POSES.map((item) => {
							const active = pose.id === item.id;
							const sheetUrl = item.sheet === "directions" ? galleryDirections : reactions;
							const ready = item.sheet === "directions" ? directionsReady : reactionsReady;
							return (
								<Tooltip key={item.id}>
									<TooltipTrigger asChild>
										<button
											type="button"
											aria-pressed={active}
											aria-label={item.label}
											onClick={() => setPose(item)}
											className={cn(
												"relative aspect-square w-full cursor-pointer overflow-hidden rounded-lg border bg-card transition-[transform,border-color,background-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-2xl",
												active
													? "border-primary bg-primary/10 ring-2 ring-primary/40"
													: "border-border/60 pointer-fine:hover:border-border pointer-fine:hover:bg-card/80",
											)}
										>
											{ready && (
												<span
													aria-hidden="true"
													className="absolute inset-0.5 block bg-no-repeat"
													style={getSpriteStyle(sheetUrl, item.cell)}
												/>
											)}
										</button>
									</TooltipTrigger>
									<TooltipContent side="top">{item.label}</TooltipContent>
								</Tooltip>
							);
						})}
					</div>
				</div>
			</div>

			{/* Balanced Action Bar */}
			<div className="flex flex-col gap-2 sm:flex-row sm:items-center">
				<Button
					type="button"
					size="lg"
					data-copied={copied ? "" : undefined}
					data-failed={copyFailed ? "" : undefined}
					aria-busy={copying || undefined}
					onClick={handleCopy}
					className="h-10 w-full cursor-pointer gap-2 rounded-xl px-4 text-xs font-semibold tracking-wide shadow-xs transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 sm:flex-1 squircle:rounded-2xl"
				>
					<span className="relative flex size-3.5 items-center justify-center" aria-hidden="true">
						{copying ? (
							<LoaderCircleIcon className="size-3.5 animate-spin motion-reduce:animate-none" />
						) : (
							<>
								<CopyIcon
									className={cn(
										COPY_ICON_CLASS,
										copied ? "scale-90 opacity-0 blur-[2px]" : "scale-100 opacity-100 blur-none",
									)}
								/>
								<CheckIcon
									className={cn(
										COPY_ICON_CLASS,
										copied ? "scale-100 opacity-100 blur-none" : "scale-90 opacity-0 blur-[2px]",
									)}
								/>
							</>
						)}
					</span>
					<span>
						{copying
							? copy.copyingSticker
							: copied
								? copy.stickerCopied
								: copyFailed
									? copy.copyFailed
									: copy.copySticker}
					</span>
				</Button>

				<div className="flex items-center gap-2 sm:shrink-0">
					{canShare && (
						<Button
							type="button"
							variant="secondary"
							size="lg"
							disabled={sharing}
							aria-busy={sharing || undefined}
							onClick={handleShare}
							className="h-10 flex-1 cursor-pointer gap-1.5 rounded-xl px-4 text-xs font-semibold transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 sm:flex-none squircle:rounded-2xl"
						>
							<Share2Icon className="size-3.5" aria-hidden="true" />
							<span>{copy.shareSticker}</span>
						</Button>
					)}

					<Button
						type="button"
						variant="secondary"
						size="lg"
						onClick={handleSave}
						className="h-10 flex-1 cursor-pointer gap-1.5 rounded-xl px-4 text-xs font-semibold transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 sm:flex-none squircle:rounded-2xl"
					>
						<DownloadIcon className="size-3.5" aria-hidden="true" />
						<span>{copy.saveSticker}</span>
					</Button>
				</div>

				{/* Live region outside the button for screen-reader copy feedback */}
				<span className="sr-only" role="status" aria-live="polite" data-status={copyStatus}>
					{copyAnnouncement}
				</span>
			</div>
		</div>
	);
}
