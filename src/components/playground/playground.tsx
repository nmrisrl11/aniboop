"use client";

import {
	CharacterCatalog,
	type CharacterCatalogEntry,
} from "@/components/catalog/character-catalog";
import { BoopOrderSelect } from "@/components/header/boop-order-select";
import { ReactionSoundToggle } from "@/components/header/reaction-sound-toggle";
import { BoopDirectionsIcon, BoopPlaygroundIcon, BoopReactionsIcon } from "@/components/icons";
import { AppShell } from "@/components/layout/app-shell";
import { Mascot, type LockedMascotFrame, type Reaction } from "@/components/mascot/mascot";
import { FrameInspector } from "@/components/playground/frame-inspector";
import { SheetDropzone, type UploadedSheet } from "@/components/playground/sheet-dropzone";
import { SnippetGenerator } from "@/components/playground/snippet-generator";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { resolveGalleryCharacters, type CatalogCharacter } from "@/data/character-types";
import { useBoopOrder } from "@/hooks/use-boop-order";
import { useReactionSound } from "@/hooks/use-reaction-sound";
import { getMascotAssetUrl } from "@/lib/assets";
import { brand } from "@/lib/brand";
import {
	DEFAULT_SNIPPET_PAYOFFS,
	DEFAULT_SNIPPET_PINCH,
	DEFAULT_SNIPPET_RELEASE,
	DEFAULT_SNIPPET_SIZE,
} from "@/lib/mascot-snippet";
import { DIRECTIONS } from "@/lib/mascot-sprites";
import { CHARACTER_QUERY_KEY, characterQueryParser } from "@/lib/search-params";
import { detectImageTransparency } from "@/lib/sheet-validation";
import { cn } from "@/lib/utils";
import {
	ArrowLeftIcon,
	ArrowUpRightIcon,
	Code2Icon,
	Grid3X3Icon,
	LayoutGridIcon,
	ShieldCheckIcon,
	Trash2Icon,
	XIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useQueryState, type Options } from "nuqs";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";

type SheetSlot = "directions" | "reactions";
type WorkbenchTab = "inspector" | "snippet";

const ALLOWED_MIME_TYPES = new Set(["image/png", "image/webp", "image/jpeg", "image/avif"]);

const copy = brand.playground;

function isSupportedImageFile(file: File): boolean {
	if (ALLOWED_MIME_TYPES.has(file.type)) return true;
	return /\.(png|webp|jpe?g|avif)$/i.test(file.name);
}

function inferSlotFromFilename(filename: string): SheetSlot | null {
	const lower = filename.toLowerCase();
	if (/(direction|gaze|look|pose)/.test(lower)) return "directions";
	if (/(reaction|boop|express|emote)/.test(lower)) return "reactions";
	return null;
}

function loadImageSheet(file: File): Promise<UploadedSheet> {
	return new Promise((resolve, reject) => {
		const url = URL.createObjectURL(file);
		const img = new window.Image();
		img.onload = () => {
			resolve({
				url,
				name: file.name,
				width: img.naturalWidth,
				height: img.naturalHeight,
				hasTransparency: detectImageTransparency(img),
			});
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error(copy.loadError));
		};
		img.src = url;
	});
}

function revokeIfBlobUrl(url: string | null) {
	if (url?.startsWith("blob:")) {
		URL.revokeObjectURL(url);
	}
}

type SetCharacterQuery = (value: string | null, options?: Options) => Promise<URLSearchParams>;

function PlaygroundCharacterQuerySync({
	onQueryChange,
	setQueryRef,
}: {
	onQueryChange: (characterId: string | null) => void;
	setQueryRef: React.RefObject<SetCharacterQuery | null>;
}) {
	const [characterId, setCharacterId] = useQueryState(
		CHARACTER_QUERY_KEY,
		characterQueryParser.withOptions({ history: "replace" }),
	);

	useEffect(() => {
		setQueryRef.current = setCharacterId;
		return () => {
			if (setQueryRef.current === setCharacterId) {
				setQueryRef.current = null;
			}
		};
	}, [setCharacterId, setQueryRef]);

	useEffect(() => {
		onQueryChange(characterId);
	}, [characterId, onQueryChange]);

	return null;
}

export function Playground({ catalog }: { catalog: readonly CatalogCharacter[] }) {
	const characters = useMemo(() => resolveGalleryCharacters(catalog), [catalog]);
	const charactersById = useMemo(
		() => new Map(characters.map((character) => [character.id, character])),
		[characters],
	);
	const [catalogOpen, setCatalogOpen] = useState(false);
	const [mascotLabel, setMascotLabel] = useState("Uploaded mascot preview");
	const { boopOrder, setBoopOrder } = useBoopOrder();
	const [directions, setDirections] = useState<UploadedSheet | null>(null);
	const [reactions, setReactions] = useState<UploadedSheet | null>(null);
	const [errors, setErrors] = useState<Record<SheetSlot, string | null>>({
		directions: null,
		reactions: null,
	});
	const [lastReaction, setLastReaction] = useState<Reaction | null>(null);
	const [lockedFrame, setLockedFrame] = useState<LockedMascotFrame | null>(null);
	const [activeToolTab, setActiveToolTab] = useState<WorkbenchTab | null>(null);
	const [snippetSize, setSnippetSize] = useState<number>(DEFAULT_SNIPPET_SIZE);
	const [payoffs, setPayoffs] = useState<Reaction[]>(() => [...DEFAULT_SNIPPET_PAYOFFS]);
	const [pinchReaction, setPinchReaction] = useState<Reaction>(DEFAULT_SNIPPET_PINCH);
	const [releaseReaction, setReleaseReaction] = useState<Reaction>(DEFAULT_SNIPPET_RELEASE);
	const [soundCallbackOverride, setSoundCallbackOverride] = useState<boolean | null>(null);
	const loadedCatalogIdRef = useRef<string | null>(null);
	const setCharacterQueryRef = useRef<SetCharacterQuery | null>(null);
	const { soundEnabled, toggleSound, resumeSound, playReactionSound } = useReactionSound();
	const includeSoundCallback = soundCallbackOverride ?? soundEnabled;

	const urlsRef = useRef<{ directions: string | null; reactions: string | null }>({
		directions: null,
		reactions: null,
	});
	const mountedRef = useRef(true);
	const slotRequestIdRef = useRef<{ directions: number; reactions: number }>({
		directions: 0,
		reactions: 0,
	});

	useEffect(() => {
		mountedRef.current = true;
		const tracked = urlsRef.current;
		return () => {
			mountedRef.current = false;
			revokeIfBlobUrl(tracked.directions);
			revokeIfBlobUrl(tracked.reactions);
		};
	}, []);

	const setSheet = useCallback((slot: SheetSlot, next: UploadedSheet | null) => {
		const previousUrl = urlsRef.current[slot];
		if (previousUrl && previousUrl !== next?.url) {
			revokeIfBlobUrl(previousUrl);
		}
		urlsRef.current[slot] = next?.url ?? null;

		if (slot === "directions") {
			setDirections(next);
		} else {
			setReactions(next);
		}
	}, []);

	const assignFileToSlot = useCallback(
		async (slot: SheetSlot, file: File) => {
			const requestId = ++slotRequestIdRef.current[slot];
			if (!isSupportedImageFile(file)) {
				setErrors((prev) => ({ ...prev, [slot]: copy.invalidFileError }));
				return;
			}

			setErrors((prev) => ({ ...prev, [slot]: null }));
			try {
				const loaded = await loadImageSheet(file);
				if (!mountedRef.current || slotRequestIdRef.current[slot] !== requestId) {
					revokeIfBlobUrl(loaded.url);
					return;
				}
				loadedCatalogIdRef.current = null;
				setSheet(slot, loaded);
				setMascotLabel("Uploaded mascot preview");
				setLastReaction(null);
				setLockedFrame(null);
				void setCharacterQueryRef.current?.(null, { history: "replace" });
			} catch {
				if (!mountedRef.current || slotRequestIdRef.current[slot] !== requestId) return;
				setErrors((prev) => ({ ...prev, [slot]: copy.loadError }));
			}
		},
		[setSheet],
	);

	const handleFilesSelected = useCallback(
		(targetSlot: SheetSlot, incoming: FileList | File[]) => {
			const files = Array.from(incoming);
			if (files.length === 0) return;

			if (files.length === 1) {
				void assignFileToSlot(targetSlot, files[0]);
				return;
			}

			// Support dropping both sheets at once onto either dropzone.
			const pair = files.slice(0, 2);
			const [first, second] = pair;
			const firstGuess = inferSlotFromFilename(first.name);
			const secondGuess = inferSlotFromFilename(second.name);

			if (firstGuess && secondGuess && firstGuess !== secondGuess) {
				void assignFileToSlot(firstGuess, first);
				void assignFileToSlot(secondGuess, second);
				return;
			}

			if (firstGuess) {
				const otherSlot: SheetSlot = firstGuess === "directions" ? "reactions" : "directions";
				void assignFileToSlot(firstGuess, first);
				void assignFileToSlot(otherSlot, second);
				return;
			}

			if (secondGuess) {
				const otherSlot: SheetSlot = secondGuess === "directions" ? "reactions" : "directions";
				void assignFileToSlot(secondGuess, second);
				void assignFileToSlot(otherSlot, first);
				return;
			}

			const otherSlot: SheetSlot = targetSlot === "directions" ? "reactions" : "directions";
			void assignFileToSlot(targetSlot, first);
			void assignFileToSlot(otherSlot, second);
		},
		[assignFileToSlot],
	);

	const handleClearAll = useCallback(() => {
		slotRequestIdRef.current.directions += 1;
		slotRequestIdRef.current.reactions += 1;
		loadedCatalogIdRef.current = null;
		setSheet("directions", null);
		setSheet("reactions", null);
		setErrors({ directions: null, reactions: null });
		setMascotLabel("Uploaded mascot preview");
		setLastReaction(null);
		setLockedFrame(null);
		setActiveToolTab(null);
		void setCharacterQueryRef.current?.(null, { history: "replace" });
	}, [setSheet]);

	const loadCatalogCharacter = useCallback(
		(character: CharacterCatalogEntry) => {
			slotRequestIdRef.current.directions += 1;
			slotRequestIdRef.current.reactions += 1;
			loadedCatalogIdRef.current = character.id;
			const directionsAsset = getMascotAssetUrl({
				id: character.id,
				type: "directions",
				quality: "1080",
				version: character.v,
				fallbackUrl: character.galleryDirections,
			});
			const reactionsAsset = getMascotAssetUrl({
				id: character.id,
				type: "reactions",
				quality: "1080",
				version: character.v,
				fallbackUrl: character.reactions,
			});
			const dimensions = directionsAsset.isR2 ? 1080 : 504;

			setSheet("directions", {
				url: directionsAsset.url,
				name: directionsAsset.filename,
				width: dimensions,
				height: dimensions,
			});
			setSheet("reactions", {
				url: reactionsAsset.url,
				name: reactionsAsset.filename,
				width: dimensions,
				height: dimensions,
			});
			setErrors({ directions: null, reactions: null });
			setMascotLabel(character.name);
			setLastReaction(null);
			setLockedFrame(null);
		},
		[setSheet],
	);

	const handleSelectCatalogCharacter = useCallback(
		(character: CharacterCatalogEntry) => {
			setCatalogOpen(false);
			loadCatalogCharacter(character);
			void setCharacterQueryRef.current?.(character.id, { history: "replace" });
		},
		[loadCatalogCharacter],
	);

	const handleQueryCharacterChange = useCallback(
		(characterId: string | null) => {
			if (!characterId) return;

			const match = charactersById.get(characterId);
			if (!match) {
				void setCharacterQueryRef.current?.(null, { history: "replace" });
				return;
			}

			if (loadedCatalogIdRef.current !== match.id) {
				loadCatalogCharacter(match);
			}
		},
		[charactersById, loadCatalogCharacter],
	);

	const handleReact = useCallback(
		(reaction: Reaction) => {
			setLastReaction(reaction);
			playReactionSound(reaction);
		},
		[playReactionSound],
	);

	const handleSelectDirectionFrame = useCallback((cell: number) => {
		setLockedFrame((prev) =>
			prev?.sheet === "directions" && prev.cell === cell ? null : { sheet: "directions", cell },
		);
	}, []);

	const handleSelectReactionFrame = useCallback(
		(reaction: Reaction) => {
			const isUnlocking = lockedFrame?.sheet === "reactions" && lockedFrame.reaction === reaction;
			setLockedFrame(isUnlocking ? null : { sheet: "reactions", reaction });
			if (!isUnlocking) {
				resumeSound();
				playReactionSound(reaction);
			}
		},
		[lockedFrame, playReactionSound, resumeSound],
	);

	const handleToggleToolTab = useCallback((tab: WorkbenchTab) => {
		setActiveToolTab((prev) => (prev === tab ? null : tab));
	}, []);

	const loadedCount = Number(directions !== null) + Number(reactions !== null);
	const hasAnySheet = loadedCount > 0;
	const activeDirectionsUrl = directions?.url ?? reactions?.url ?? null;
	const activeReactionsUrl = reactions?.url ?? directions?.url ?? null;
	const lockedFrameLabel =
		lockedFrame === null
			? null
			: lockedFrame.sheet === "directions"
				? DIRECTIONS[lockedFrame.cell]
				: lockedFrame.reaction;

	return (
		<>
			<Suspense fallback={null}>
				<PlaygroundCharacterQuerySync
					onQueryChange={handleQueryCharacterChange}
					setQueryRef={setCharacterQueryRef}
				/>
			</Suspense>
			<AppShell
				header={
					<header className="sticky inset-x-0 top-0 z-20 flex h-14 w-full shrink-0 items-center justify-between gap-3 bg-shell px-3 select-none sm:px-4 md:h-13">
						<div className="flex items-center gap-2">
							<Link
								href="/"
								title={copy.backToGallery}
								aria-label={copy.backToGallery}
								className="aniboop-logo-trigger flex items-center rounded-lg corner-squircle focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring squircle:rounded-xl"
							>
								<Image
									src="/brand/aniboop-logo.svg"
									alt={brand.name}
									title={brand.name}
									width={90}
									height={25}
									preload
									draggable={false}
									className="aspect-90/25 h-6.25 w-22.5"
								/>
							</Link>
							<div aria-hidden="true" className="mx-1 hidden h-4 w-px bg-border sm:block" />
							<Button
								asChild
								variant="ghost"
								size="default"
								className="hidden h-8 gap-1.5 px-2.5 text-xs font-medium text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 sm:inline-flex"
							>
								<Link href="/" title={copy.backToGallery}>
									<ArrowLeftIcon className="size-3.5" aria-hidden="true" />
									{copy.backToGallery}
								</Link>
							</Button>
						</div>

						<div className="flex items-center gap-1">
							<BoopOrderSelect value={boopOrder} onValueChange={setBoopOrder} />
							<div aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-border" />
							<ThemeSwitcher />
							<ReactionSoundToggle enabled={soundEnabled} onToggle={toggleSound} />
						</div>
					</header>
				}
				mainClassName="flex flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-10"
			>
				<div className="w-full max-w-4xl">
					<div className="mb-6 flex flex-col items-center text-center">
						<Button
							asChild
							variant="ghost"
							size="sm"
							className="mb-2 text-muted-foreground hover:text-foreground sm:hidden"
						>
							<Link href="/" title={copy.backToGallery}>
								<ArrowLeftIcon className="size-3.5" aria-hidden="true" />
								{copy.backToGallery}
							</Link>
						</Button>
						<h1 className="font-heading text-3xl tracking-tight text-foreground sm:text-4xl">
							{copy.heading}
						</h1>
						<p className="mt-2 max-w-xl text-sm leading-relaxed text-balance text-muted-foreground sm:text-base">
							{copy.description}
						</p>
					</div>

					<div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm corner-squircle squircle:rounded-[44px]">
						<div className="grid grid-cols-1 lg:grid-cols-[minmax(0,22rem)_1fr]">
							{/* Upload controls pane */}
							<section
								aria-label={copy.sheetsHeading}
								className="flex flex-col justify-between gap-4 border-b border-border p-5 sm:p-6 lg:border-r lg:border-b-0"
							>
								<div className="flex flex-col gap-3">
									<div className="flex h-7 items-center justify-between gap-2">
										<h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
											{copy.sheetsHeading}
										</h2>
										<div className="flex items-center gap-1">
											<Tooltip>
												<TooltipTrigger asChild>
													<Button
														type="button"
														variant="ghost"
														size="xs"
														onClick={() => setCatalogOpen(true)}
														aria-label={copy.pickFromCatalog}
														aria-haspopup="dialog"
														aria-expanded={catalogOpen}
														className="text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
													>
														<LayoutGridIcon className="size-3" aria-hidden="true" />
														{brand.galleryControls.catalog}
													</Button>
												</TooltipTrigger>
												<TooltipContent side="top">{copy.pickFromCatalog}</TooltipContent>
											</Tooltip>
											{hasAnySheet && (
												<Button
													type="button"
													variant="ghost"
													size="xs"
													onClick={handleClearAll}
													className="text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
												>
													<Trash2Icon className="size-3" aria-hidden="true" />
													{copy.clearAll}
												</Button>
											)}
										</div>
									</div>

									<SheetDropzone
										label={copy.directionsLabel}
										hint={copy.directionsHint}
										icon={BoopDirectionsIcon}
										sheet={directions}
										error={errors.directions}
										onFilesSelected={(files) => handleFilesSelected("directions", files)}
										onRemove={() => {
											slotRequestIdRef.current.directions += 1;
											loadedCatalogIdRef.current = null;
											setSheet("directions", null);
											setErrors((prev) => ({ ...prev, directions: null }));
											setLockedFrame((prev) => (prev?.sheet === "directions" ? null : prev));
											void setCharacterQueryRef.current?.(null, { history: "replace" });
										}}
									/>

									<SheetDropzone
										label={copy.reactionsLabel}
										hint={copy.reactionsHint}
										icon={BoopReactionsIcon}
										sheet={reactions}
										error={errors.reactions}
										onFilesSelected={(files) => handleFilesSelected("reactions", files)}
										onRemove={() => {
											slotRequestIdRef.current.reactions += 1;
											loadedCatalogIdRef.current = null;
											setSheet("reactions", null);
											setErrors((prev) => ({ ...prev, reactions: null }));
											setLockedFrame((prev) => (prev?.sheet === "reactions" ? null : prev));
											void setCharacterQueryRef.current?.(null, { history: "replace" });
										}}
									/>
								</div>

								<p className="text-xs leading-relaxed text-muted-foreground">{copy.dropTip}</p>
							</section>

							{/* Live preview stage */}
							<section
								aria-label="Live mascot preview"
								onPointerDown={resumeSound}
								onKeyDown={resumeSound}
								className="flex min-h-88 flex-col justify-between bg-background/45 p-5 sm:min-h-96 sm:p-6"
							>
								<div className="flex h-7 items-center justify-between gap-2">
									<span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
										<span
											aria-hidden="true"
											className={
												loadedCount === 2
													? "size-1.5 rounded-full bg-emerald-500"
													: loadedCount === 1
														? "size-1.5 rounded-full bg-amber-500"
														: "size-1.5 rounded-full bg-muted-foreground/40"
											}
										/>
										{loadedCount === 2
											? "Ready to boop"
											: loadedCount === 1
												? "1 of 2 sheets loaded"
												: "Live preview"}
									</span>

									{hasAnySheet && lockedFrameLabel ? (
										<button
											type="button"
											onClick={() => setLockedFrame(null)}
											className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground transition-colors hover:bg-primary/20 focus-visible:outline-2 focus-visible:outline-ring"
										>
											<span>{lockedFrameLabel}</span>
											<XIcon className="size-3 text-muted-foreground" aria-hidden="true" />
											<span className="sr-only">Resume live preview</span>
										</button>
									) : (
										hasAnySheet &&
										lastReaction && (
											<span
												key={lastReaction}
												className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-[11px] font-medium text-secondary-foreground transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none starting:scale-95 starting:opacity-0"
											>
												{lastReaction}
											</span>
										)
									)}
								</div>

								<div className="my-4 flex flex-1 flex-col items-center justify-center">
									{activeDirectionsUrl && activeReactionsUrl ? (
										<div className="flex flex-col items-center gap-4 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none starting:scale-95 starting:opacity-0">
											<Mascot
												directions={activeDirectionsUrl}
												reactions={activeReactionsUrl}
												label={mascotLabel}
												size={216}
												mode={boopOrder}
												payoffs={payoffs}
												pinchReaction={pinchReaction}
												releaseReaction={releaseReaction}
												lockedFrame={lockedFrame}
												onUnlockFrame={() => setLockedFrame(null)}
												trackPointer={lockedFrame === null}
												trackAcrossPage
												onReact={handleReact}
											/>

											{(!directions || !reactions) && (
												<p className="max-w-xs text-center text-xs text-muted-foreground">
													{!reactions ? copy.missingReactions : copy.missingDirections}
												</p>
											)}
										</div>
									) : (
										<div className="flex max-w-xs flex-col items-center text-center">
											<div className="flex size-20 items-center justify-center rounded-2xl border border-dashed border-input/70 bg-card/80 text-muted-foreground corner-squircle squircle:rounded-[32px]">
												<BoopPlaygroundIcon className="size-7" aria-hidden="true" />
											</div>
											<h2 className="mt-4 font-heading text-xl text-foreground">
												{copy.emptyTitle}
											</h2>
											<p className="mt-1 text-sm leading-relaxed text-balance text-muted-foreground">
												{copy.emptyDescription}
											</p>
										</div>
									)}
								</div>

								<p className="text-center text-xs text-muted-foreground">
									{lockedFrameLabel
										? "Frame locked — click the active cell or boop the mascot to resume live"
										: hasAnySheet
											? copy.previewHint
											: "PNG, WebP, JPEG, or AVIF · 3 × 3 grid"}
								</p>
							</section>
						</div>

						{/* Collapsible workbench tools: Frame Inspector & Embed Code */}
						{hasAnySheet && (
							<section aria-label="Playground tools" className="border-t border-border bg-card/60">
								<div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 sm:px-6">
									<div
										className="flex items-center gap-1.5"
										role="tablist"
										aria-label="Workbench tools"
									>
										<button
											type="button"
											role="tab"
											aria-selected={activeToolTab === "inspector"}
											onClick={() => handleToggleToolTab("inspector")}
											className={cn(
												"inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-[transform,border-color,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl",
												activeToolTab === "inspector"
													? "border-primary/40 bg-primary/10 text-foreground"
													: "border-border bg-background text-muted-foreground hover:text-foreground",
											)}
										>
											<Grid3X3Icon className="size-3.5" aria-hidden="true" />
											Inspect frames
										</button>
										<button
											type="button"
											role="tab"
											aria-selected={activeToolTab === "snippet"}
											onClick={() => handleToggleToolTab("snippet")}
											className={cn(
												"inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-[transform,border-color,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl",
												activeToolTab === "snippet"
													? "border-primary/40 bg-primary/10 text-foreground"
													: "border-border bg-background text-muted-foreground hover:text-foreground",
											)}
										>
											<Code2Icon className="size-3.5" aria-hidden="true" />
											Embed code
										</button>
									</div>

									{lockedFrameLabel && (
										<Button
											type="button"
											variant="ghost"
											size="xs"
											onClick={() => setLockedFrame(null)}
											className="text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
										>
											<XIcon className="size-3" aria-hidden="true" />
											Resume live
										</Button>
									)}
								</div>

								{activeToolTab === "inspector" && (
									<div
										role="tabpanel"
										className="border-t border-border/70 p-5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none sm:p-6 starting:translate-y-1 starting:opacity-0"
									>
										<FrameInspector
											directionsUrl={directions?.url ?? null}
											reactionsUrl={reactions?.url ?? null}
											lockedFrame={lockedFrame}
											onSelectDirection={handleSelectDirectionFrame}
											onSelectReaction={handleSelectReactionFrame}
										/>
									</div>
								)}

								{activeToolTab === "snippet" && (
									<div
										role="tabpanel"
										className="border-t border-border/70 p-5 transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none sm:p-6 starting:translate-y-1 starting:opacity-0"
									>
										<SnippetGenerator
											directionsName={directions?.name ?? null}
											reactionsName={reactions?.name ?? null}
											label={mascotLabel}
											mode={boopOrder}
											size={snippetSize}
											onSizeChange={setSnippetSize}
											payoffs={payoffs}
											onPayoffsChange={setPayoffs}
											pinchReaction={pinchReaction}
											onPinchReactionChange={setPinchReaction}
											releaseReaction={releaseReaction}
											onReleaseReactionChange={setReleaseReaction}
											includeSoundCallback={includeSoundCallback}
											onIncludeSoundCallbackChange={setSoundCallbackOverride}
										/>
									</div>
								)}
							</section>
						)}

						{/* Unified workbench footer: page-mascot callout + privacy assurance */}
						<div className="flex flex-col items-center justify-between gap-2.5 border-t border-border bg-muted/25 px-5 py-3.5 text-xs text-muted-foreground sm:flex-row sm:px-6">
							<p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 sm:justify-start">
								<span>{copy.createOwnPrompt}</span>
								<a
									href={copy.createOwnHref}
									title={copy.createOwnAction}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-0.5 rounded-xs font-medium text-primary underline decoration-primary/40 underline-offset-4 transition-[color,text-decoration-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-primary/80 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
								>
									{copy.createOwnAction}
									<ArrowUpRightIcon className="size-3.5 shrink-0" aria-hidden="true" />
								</a>
							</p>
							<span className="inline-flex shrink-0 items-center gap-1.5">
								<ShieldCheckIcon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
								{copy.privacyNote}
							</span>
						</div>
					</div>
				</div>
			</AppShell>

			<CharacterCatalog
				characters={characters}
				open={catalogOpen}
				onOpenChange={setCatalogOpen}
				onSelectCharacter={handleSelectCatalogCharacter}
				hideTrigger
				actionLabel={copy.loadInPlayground}
			/>
		</>
	);
}
