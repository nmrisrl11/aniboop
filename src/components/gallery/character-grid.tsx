"use client";

import { setBoopWavePaused } from "@/components/mascot/boop-wave";
import { Mascot, type BoopOrder, type ReactMeta } from "@/components/mascot/mascot";
import { setPagePointerPaused } from "@/components/mascot/page-pointer";
import { BloomImageLoader } from "@/components/ui/image-loader";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { GalleryCharacter } from "@/data/characters";
import { useStickerCopy } from "@/hooks/use-sticker-copy";
import { brand } from "@/lib/brand";
import { decodeImage, isImageDecoded } from "@/lib/image-decode";
import type { Reaction } from "@/lib/mascot-sprites";
import { cn } from "@/lib/utils";
import { CheckIcon, HeartIcon, LoaderCircleIcon, Maximize2Icon, StickerIcon } from "lucide-react";
import {
	memo,
	useCallback,
	useEffect,
	useImperativeHandle,
	useMemo,
	useRef,
	useState,
	type Ref,
} from "react";
import ThiingsGrid, {
	DRAG_THRESHOLD,
	getPositionForItemIndex,
	type ItemConfig,
} from "./thiings-grid";

const GRID_SIZE = 252;
const PREVIEW_SIZE = 168;
const LOADER_FADE_MS = 220;
const HIGHLIGHT_DURATION_MS = 1400;
const MIN_VISIBLE_RATIO = 0.01;
const MIN_FOCUS_RATIO = 0.5;
type TileVisibility = "outside" | "partial" | "focusable";
type DecodeState = { url: string; status: "cached" | "loaded" | "failed" };

export type CharacterGridHandle = {
	jumpToIndex: (index: number) => void;
};

const visibilityCallbacks = new WeakMap<Element, (entry: IntersectionObserverEntry) => void>();
let tileObserver: IntersectionObserver | undefined;

const CharacterTile = memo(function CharacterTile({
	character,
	bloomDelayMs,
	boopOrder,
	isFavorite,
	highlighted,
	onReact,
	onSelectCharacter,
	onToggleFavorite,
}: {
	character: GalleryCharacter;
	bloomDelayMs: number;
	boopOrder: BoopOrder;
	isFavorite: boolean;
	highlighted: boolean;
	onReact?: (reaction: Reaction, characterId: string, meta?: ReactMeta) => void;
	onSelectCharacter?: (character: GalleryCharacter) => void;
	onToggleFavorite?: (id: string) => void;
}) {
	const { preview, galleryDirections, reactions } = character;
	const [visibility, setVisibility] = useState<TileVisibility>("outside");
	const [decodeState, setDecodeState] = useState<DecodeState | null>(() =>
		isImageDecoded(preview) ? { url: preview, status: "cached" } : null,
	);
	const [dismissedPreview, setDismissedPreview] = useState<string | null>(() =>
		isImageDecoded(preview) ? preview : null,
	);
	const {
		announcement: stickerAnnouncement,
		copying: copyingSticker,
		copied: stickerCopied,
		failed: stickerCopyFailed,
		copySticker,
	} = useStickerCopy();

	const activeStatus =
		decodeState?.url === preview
			? decodeState.status
			: isImageDecoded(preview)
				? "cached"
				: "loading";
	const previewReady = activeStatus === "cached" || activeStatus === "loaded";
	const previewSettled = previewReady || activeStatus === "failed";
	const showLoader = visibility !== "outside" && dismissedPreview !== preview;

	useEffect(() => {
		if (visibility === "outside" || previewSettled) return;
		let active = true;
		const controller = new AbortController();
		void decodeImage(preview, { priority: "high", signal: controller.signal }).then((decoded) => {
			if (active && !controller.signal.aborted) {
				setDecodeState({ url: preview, status: decoded ? "loaded" : "failed" });
			}
		});
		return () => {
			active = false;
			controller.abort();
		};
	}, [preview, previewSettled, visibility]);

	useEffect(() => {
		if (!previewSettled || dismissedPreview === preview) return;
		const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches
			? 0
			: LOADER_FADE_MS;
		const timer = window.setTimeout(() => setDismissedPreview(preview), delay);
		return () => window.clearTimeout(timer);
	}, [dismissedPreview, preview, previewSettled]);

	const observeArt = useCallback((element: HTMLDivElement | null) => {
		if (!element) return;
		const observer = (tileObserver ??= new IntersectionObserver(
			(entries) => {
				for (const entry of entries) visibilityCallbacks.get(entry.target)?.(entry);
			},
			{ threshold: [MIN_VISIBLE_RATIO, MIN_FOCUS_RATIO] },
		));
		const restoreGridFocus = () => {
			if (element.contains(document.activeElement)) {
				element.closest<HTMLElement>('[role="region"]')?.focus({ preventScroll: true });
			}
		};

		visibilityCallbacks.set(element, ({ intersectionRatio }) => {
			if (intersectionRatio >= MIN_FOCUS_RATIO) {
				setVisibility("focusable");
			} else if (intersectionRatio >= MIN_VISIBLE_RATIO) {
				setVisibility("partial");
			} else {
				restoreGridFocus();
				setVisibility("outside");
				setDecodeState((current) => (current?.status === "failed" ? null : current));
			}
		});
		observer.observe(element);
		return () => {
			restoreGridFocus();
			observer.unobserve(element);
			visibilityCallbacks.delete(element);
		};
	}, []);

	const handleReact = useCallback(
		(reaction: Reaction, meta?: ReactMeta) => {
			onReact?.(reaction, character.id, meta);
		},
		[onReact, character.id],
	);

	return (
		<div
			className={cn(
				"group/tile absolute inset-2 flex flex-col items-center justify-center gap-2 rounded-3xl border bg-card px-4 py-2.5 text-card-foreground shadow-xs transition-[box-shadow,border-color] duration-300 ease-out corner-squircle motion-reduce:transition-none squircle:rounded-[44px]",
				highlighted && "border-primary/50 ring-2 ring-primary/70",
			)}
		>
			{showLoader && (
				<div
					aria-hidden="true"
					className={cn(
						"pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-200 ease-out motion-reduce:transition-none",
						previewSettled ? "opacity-0" : "opacity-100",
					)}
				>
					<BloomImageLoader delayMs={bloomDelayMs} className="size-40" />
				</div>
			)}
			<div
				ref={observeArt}
				className="shrink-0"
				style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
			>
				{visibility !== "outside" && previewReady && (
					<Mascot
						preview={preview}
						directions={galleryDirections}
						reactions={reactions}
						label={character.name}
						size={PREVIEW_SIZE}
						className={cn(
							"rounded-2xl",
							activeStatus === "loaded" &&
								"animate-in duration-200 ease-out fade-in motion-reduce:animate-none",
						)}
						mode={boopOrder}
						onReact={onReact ? handleReact : undefined}
						dragThreshold={DRAG_THRESHOLD}
						tabIndex={visibility === "focusable" ? 0 : -1}
						trackPointer
						trackAcrossPage
						participateInWave={visibility === "focusable"}
					/>
				)}
			</div>
			{visibility === "focusable" && previewSettled && (
				<>
					{/* Quiet favorite indicator at rest; fades out seamlessly when the action pill reveals */}
					{isFavorite && !(copyingSticker || stickerCopied || stickerCopyFailed) && (
						<span
							aria-hidden="true"
							className="pointer-events-none absolute top-3 right-3 z-10 flex size-6 items-center justify-center text-rose-500 transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-focus-within/tile:opacity-0 group-hover/tile:opacity-0 motion-reduce:transition-none max-md:hidden"
						>
							<HeartIcon className="size-3.5 fill-current" />
						</span>
					)}
					<div
						className={cn(
							"absolute top-2.5 right-2.5 z-10 flex flex-col items-center gap-0.5 rounded-xl border border-border/60 bg-card/95 p-0.5 shadow-xs transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle motion-reduce:scale-100 motion-reduce:transition-opacity max-md:top-2 max-md:right-2 max-md:scale-100 max-md:opacity-95 squircle:rounded-2xl",
							copyingSticker || stickerCopied || stickerCopyFailed
								? "scale-100 opacity-100"
								: "scale-95 opacity-0 group-focus-within/tile:scale-100 group-focus-within/tile:opacity-100 group-hover/tile:scale-100 group-hover/tile:opacity-100",
						)}
					>
						{onToggleFavorite && (
							<Tooltip>
								<TooltipTrigger asChild>
									<button
										type="button"
										aria-pressed={isFavorite}
										onClick={() => onToggleFavorite(character.id)}
										className={cn(
											"flex size-7 cursor-pointer items-center justify-center rounded-lg transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-ring active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 max-md:size-8 pointer-fine:hover:bg-muted squircle:rounded-xl",
											isFavorite
												? "text-rose-500"
												: "text-muted-foreground pointer-fine:hover:text-foreground",
										)}
										aria-label={`${isFavorite ? brand.galleryControls.removeFromFavorites : brand.galleryControls.addToFavorites}: ${character.name}`}
									>
										<HeartIcon
											className={cn("size-3.5 max-md:size-4", isFavorite && "fill-current")}
											aria-hidden="true"
										/>
									</button>
								</TooltipTrigger>
								<TooltipContent side="top">
									{isFavorite
										? brand.galleryControls.removeFromFavorites
										: brand.galleryControls.addToFavorites}
								</TooltipContent>
							</Tooltip>
						)}
						<Tooltip>
							<TooltipTrigger asChild>
								<button
									type="button"
									data-copied={stickerCopied ? "" : undefined}
									data-failed={stickerCopyFailed ? "" : undefined}
									aria-busy={copyingSticker || undefined}
									onClick={() => {
										void copySticker({
											character,
											copiedLabel: brand.galleryControls.stickerCopied,
											failedLabel: brand.galleryControls.copyStickerFailed,
										});
									}}
									className={cn(
										"flex size-7 cursor-pointer items-center justify-center rounded-lg transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-ring active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 max-md:size-8 pointer-fine:hover:bg-muted squircle:rounded-xl",
										stickerCopied
											? "text-primary"
											: copyingSticker || stickerCopyFailed
												? "text-foreground"
												: "text-muted-foreground pointer-fine:hover:text-foreground",
									)}
									aria-label={`${
										stickerCopied
											? brand.galleryControls.stickerCopied
											: stickerCopyFailed
												? brand.galleryControls.copyStickerFailed
												: brand.galleryControls.copySticker
									}: ${character.name}`}
								>
									{copyingSticker ? (
										<LoaderCircleIcon
											className="size-3.5 animate-spin motion-reduce:animate-none max-md:size-4"
											aria-hidden="true"
										/>
									) : stickerCopied ? (
										<CheckIcon className="size-3.5 max-md:size-4" aria-hidden="true" />
									) : (
										<StickerIcon className="size-3.5 max-md:size-4" aria-hidden="true" />
									)}
								</button>
							</TooltipTrigger>
							<TooltipContent side="top">
								{stickerCopied
									? brand.galleryControls.stickerCopied
									: stickerCopyFailed
										? brand.galleryControls.copyStickerFailed
										: brand.galleryControls.copySticker}
							</TooltipContent>
						</Tooltip>
						{onSelectCharacter && (
							<Tooltip>
								<TooltipTrigger asChild>
									<button
										type="button"
										onClick={() => onSelectCharacter(character)}
										className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-ring active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 max-md:size-8 pointer-fine:hover:bg-muted pointer-fine:hover:text-foreground squircle:rounded-xl"
										aria-label={`${brand.characterDetails.viewAndDownload}: ${character.name}`}
									>
										<Maximize2Icon className="size-3.5 max-md:size-4" aria-hidden="true" />
									</button>
								</TooltipTrigger>
								<TooltipContent side="top">{brand.characterDetails.viewAndDownload}</TooltipContent>
							</Tooltip>
						)}
					</div>
					<span className="sr-only" role="status" aria-live="polite">
						{stickerAnnouncement}
					</span>
				</>
			)}
			<div
				className={cn(
					"max-w-full text-center transition-opacity duration-200 ease-out select-none motion-reduce:transition-none",
					previewSettled ? "opacity-100" : "opacity-0",
				)}
			>
				<p className="truncate text-sm font-semibold">{character.name}</p>
				<p className="truncate text-xs text-muted-foreground">{character.series}</p>
			</div>
		</div>
	);
});

export const CharacterGrid = memo(function CharacterGrid({
	ref,
	characters,
	boopOrder,
	favoriteIds,
	initialIndex,
	onReact,
	onSelectCharacter,
	onToggleFavorite,
}: {
	ref?: Ref<CharacterGridHandle>;
	characters: readonly GalleryCharacter[];
	boopOrder: BoopOrder;
	favoriteIds?: ReadonlySet<string>;
	initialIndex?: number;
	onReact?: (reaction: Reaction, characterId: string, meta?: ReactMeta) => void;
	onSelectCharacter?: (character: GalleryCharacter) => void;
	onToggleFavorite?: (id: string) => void;
}) {
	const gridRef = useRef<ThiingsGrid>(null);
	const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const [highlightedIndex, setHighlightedIndex] = useState<number | null>(() =>
		initialIndex !== undefined ? initialIndex : null,
	);

	const scheduleClearHighlight = useCallback(() => {
		clearTimeout(highlightTimerRef.current);
		highlightTimerRef.current = setTimeout(() => {
			setHighlightedIndex(null);
		}, HIGHLIGHT_DURATION_MS);
	}, []);

	useEffect(() => {
		if (initialIndex !== undefined) {
			scheduleClearHighlight();
		}
		return () => {
			clearTimeout(highlightTimerRef.current);
		};
	}, [initialIndex, scheduleClearHighlight]);

	const initialPosition = useMemo(() => {
		if (initialIndex === undefined) return undefined;
		const pos = getPositionForItemIndex(initialIndex);
		return { x: -pos.x * GRID_SIZE, y: -pos.y * GRID_SIZE };
	}, [initialIndex]);

	useImperativeHandle(
		ref,
		() => ({
			jumpToIndex(index: number) {
				const pos = getPositionForItemIndex(index);
				gridRef.current?.jumpToPosition(pos);
				setHighlightedIndex(index);
				scheduleClearHighlight();
			},
		}),
		[scheduleClearHighlight],
	);

	const handleMovingChange = useCallback((moving: boolean) => {
		setPagePointerPaused(moving);
		setBoopWavePaused(moving);
	}, []);

	const renderItem = useCallback(
		({ gridIndex, position }: ItemConfig) => {
			const character = characters[gridIndex % characters.length];
			return character ? (
				<CharacterTile
					character={character}
					bloomDelayMs={-Math.round(Math.hypot(position.x, position.y) * 180)}
					boopOrder={boopOrder}
					isFavorite={favoriteIds?.has(character.id) ?? false}
					highlighted={highlightedIndex === gridIndex}
					onReact={onReact}
					onSelectCharacter={onSelectCharacter}
					onToggleFavorite={onToggleFavorite}
				/>
			) : null;
		},
		[
			characters,
			boopOrder,
			favoriteIds,
			highlightedIndex,
			onReact,
			onSelectCharacter,
			onToggleFavorite,
		],
	);
	return (
		<ThiingsGrid
			ref={gridRef}
			initialPosition={initialPosition}
			className="z-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
			label={brand.galleryHeading}
			describedBy="grid-instructions"
			gridSize={GRID_SIZE}
			renderItem={renderItem}
			onMovingChange={handleMovingChange}
		/>
	);
});
