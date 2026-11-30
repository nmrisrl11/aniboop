"use client";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { CatalogGroup, CharacterCatalogEntry } from "./types";
import { brand, getCharacterRequestUrl } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { ArrowUpRightIcon, ChevronRightIcon, LocateFixedIcon, SearchXIcon } from "lucide-react";
import Image from "next/image";
import { memo, type RefObject } from "react";

const copy = brand.galleryControls;

export const CatalogResults = memo(function CatalogResults({
	groups,
	resultsRef,
	onSelect,
	onJumpToCharacter,
	onResetFilters,
	searchQuery,
	actionLabel = brand.characterDetails.viewAndDownload,
}: {
	groups: readonly CatalogGroup[];
	resultsRef: RefObject<HTMLDivElement | null>;
	onSelect?: (character: CharacterCatalogEntry) => void;
	onJumpToCharacter?: (character: CharacterCatalogEntry) => void;
	onResetFilters: () => void;
	searchQuery?: string;
	actionLabel?: string;
}) {
	const trimmedQuery = searchQuery?.trim() ?? "";

	return (
		<div
			ref={resultsRef}
			role="region"
			aria-label={copy.catalogResults}
			tabIndex={0}
			className="catalog-scrollbar min-h-0 flex-1 scrollbar-gutter-stable overflow-y-auto overscroll-contain px-4 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-6 sm:py-5"
		>
			{groups.length === 0 ? (
				<div className="flex min-h-full flex-col items-center justify-center px-4 pt-6 pb-12 text-center">
					<div
						aria-hidden="true"
						className="flex size-16 items-center justify-center rounded-2xl border border-dashed border-border bg-muted/40 text-primary/80 corner-squircle squircle:rounded-[32px]"
					>
						<SearchXIcon className="size-6" />
					</div>
					<p className="mt-4 max-w-sm font-heading text-lg font-bold tracking-tight wrap-break-word text-foreground">
						{trimmedQuery ? copy.noCatalogResultsFor(trimmedQuery) : copy.noCatalogResults}
					</p>
					<p className="mt-1.5 max-w-sm text-sm leading-relaxed text-balance text-muted-foreground">
						{copy.catalogSearchHint}
					</p>
					<div className="mt-5 flex flex-wrap items-center justify-center gap-2">
						<Button
							asChild
							variant="secondary"
							className="group h-9 gap-1.5 px-3.5 text-xs font-semibold transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
						>
							<a
								href={getCharacterRequestUrl(trimmedQuery)}
								target="_blank"
								rel="noopener noreferrer"
							>
								<span>{copy.requestCharacter}</span>
								<ArrowUpRightIcon
									className="size-3.5 opacity-75 transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none pointer-fine:group-hover:translate-x-0.5 pointer-fine:group-hover:-translate-y-0.5 pointer-fine:group-hover:opacity-100 motion-reduce:pointer-fine:group-hover:translate-x-0 motion-reduce:pointer-fine:group-hover:translate-y-0"
									aria-hidden="true"
								/>
								<span className="sr-only"> (opens in a new tab)</span>
							</a>
						</Button>
						<Button
							type="button"
							variant="ghost"
							onClick={onResetFilters}
							className="h-9 px-3.5 text-xs font-medium text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
						>
							{copy.resetSearch}
						</Button>
					</div>
				</div>
			) : (
				<div className="flex flex-col gap-5 sm:gap-6">
					{groups.map(({ series, members }, groupIndex) => (
						<section
							key={series}
							className={cn("flex flex-col gap-2.5", groupIndex >= 2 && "catalog-section-deferred")}
						>
							<h3 className="flex items-baseline justify-between gap-3 border-b border-border pb-2 text-sm font-semibold">
								{series}
								<span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">
									{members.length}
								</span>
							</h3>
							<ul role="list" className="grid gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
								{members.map(({ character }) => {
									const { id, name, preview } = character;
									return (
										<li
											key={id}
											className="flex min-w-0 items-center rounded-xl bg-muted/60 transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle hover:bg-muted motion-reduce:transition-none squircle:rounded-3xl"
										>
											<button
												type="button"
												onClick={() => onSelect?.(character)}
												className="group flex min-w-0 flex-1 items-center justify-between gap-2.5 rounded-xl p-2 text-left transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-3xl"
												aria-label={`${actionLabel}: ${name}`}
											>
												<div className="flex min-w-0 items-center gap-2.5">
													<Image
														src={preview}
														alt=""
														aria-hidden="true"
														width={36}
														height={36}
														unoptimized
														className="aspect-square size-9 shrink-0 rounded-lg bg-card transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 squircle:rounded-xl"
													/>
													<span className="truncate text-sm font-semibold transition-colors group-hover:text-primary motion-reduce:transition-none">
														{name}
													</span>
												</div>
												{!onJumpToCharacter && (
													<ChevronRightIcon
														className="size-4 shrink-0 text-muted-foreground/60 transition-[transform,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
														aria-hidden="true"
													/>
												)}
											</button>
											{onJumpToCharacter && (
												<Tooltip>
													<TooltipTrigger asChild>
														<button
															type="button"
															onClick={() => onJumpToCharacter(character)}
															aria-label={`${copy.jumpToGrid}: ${name}`}
															className="mr-1.5 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle hover:bg-card hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl"
														>
															<LocateFixedIcon className="size-3.5" aria-hidden="true" />
														</button>
													</TooltipTrigger>
													<TooltipContent side="top">{copy.jumpToGrid}</TooltipContent>
												</Tooltip>
											)}
										</li>
									);
								})}
							</ul>
						</section>
					))}
				</div>
			)}
		</div>
	);
});
