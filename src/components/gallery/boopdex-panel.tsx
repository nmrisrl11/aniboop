"use client";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { GalleryCharacter } from "@/data/characters";
import { getBoopdexRank } from "@/hooks/use-boopdex";
import { brand } from "@/lib/brand";
import type { SeriesOption } from "@/lib/series";
import { cn } from "@/lib/utils";
import { CheckIcon, RotateCcwIcon, SparklesIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const copy = brand.boopdex;

type SeriesProgress = SeriesOption & {
	booped: number;
	complete: boolean;
};

export function BoopdexPanel({
	characters,
	seriesOptions,
	boopedIds,
	totalBoops,
	onSelectSeries,
	onReset,
}: {
	characters: readonly GalleryCharacter[];
	seriesOptions: readonly SeriesOption[];
	boopedIds: ReadonlySet<string>;
	totalBoops: number;
	onSelectSeries: (slug: string) => void;
	onReset: () => void;
}) {
	const [open, setOpen] = useState(false);
	const [confirmingReset, setConfirmingReset] = useState(false);

	useEffect(() => {
		if (!confirmingReset) return;
		const timer = window.setTimeout(() => setConfirmingReset(false), 3000);
		return () => window.clearTimeout(timer);
	}, [confirmingReset]);

	const { boopedCount, seriesProgress, completedSeriesCount } = useMemo(() => {
		const countsBySeries = new Map<string, number>();
		let matchedBooped = 0;

		if (boopedIds.size > 0) {
			for (const character of characters) {
				if (boopedIds.has(character.id)) {
					matchedBooped += 1;
					countsBySeries.set(character.series, (countsBySeries.get(character.series) ?? 0) + 1);
				}
			}
		}

		let completed = 0;
		const progress: SeriesProgress[] = [];
		for (const option of seriesOptions) {
			const booped = countsBySeries.get(option.series) ?? 0;
			const complete = option.count > 0 && booped >= option.count;
			if (complete) completed += 1;
			progress.push({ ...option, booped, complete });
		}

		return {
			boopedCount: matchedBooped,
			seriesProgress: progress,
			completedSeriesCount: completed,
		};
	}, [characters, seriesOptions, boopedIds]);

	const totalCount = characters.length;
	const percent = totalCount > 0 ? Math.round((boopedCount / totalCount) * 100) : 0;
	const rank = getBoopdexRank(boopedCount, totalCount, completedSeriesCount);
	const hasProgress = totalBoops > 0 || boopedCount > 0;

	const handleOpenChange = (nextOpen: boolean) => {
		setOpen(nextOpen);
		if (!nextOpen) setConfirmingReset(false);
	};

	const handleResetClick = () => {
		if (!confirmingReset) {
			setConfirmingReset(true);
			return;
		}
		setConfirmingReset(false);
		onReset();
	};

	return (
		<div className="pointer-events-none fixed right-5 bottom-6 z-10 hidden md:block">
			<Popover open={open} onOpenChange={handleOpenChange}>
				<PopoverTrigger asChild>
					<button
						type="button"
						aria-label={copy.triggerLabel(boopedCount, totalCount)}
						title={copy.triggerLabel(boopedCount, totalCount)}
						className="pointer-events-auto flex h-12 items-center gap-2 rounded-xl border border-foreground/12 bg-popover pr-3.5 pl-2 text-xs font-medium text-foreground shadow-xl ring-1 shadow-black/15 ring-black/5 transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 dark:border-white/14 dark:shadow-black/60 dark:ring-white/6 squircle:rounded-3xl"
					>
						<span
							aria-hidden="true"
							className={cn(
								"flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle motion-reduce:transition-none squircle:rounded-full",
								hasProgress
									? "bg-primary text-primary-foreground"
									: "bg-primary/12 text-primary dark:bg-primary/18",
							)}
						>
							<SparklesIcon className="size-3.5" />
						</span>
						<span className="font-mono text-xs font-semibold tabular-nums">
							{boopedCount}
							<span className="text-muted-foreground">/{totalCount}</span>
						</span>
					</button>
				</PopoverTrigger>
				<PopoverContent
					side="top"
					align="end"
					sideOffset={10}
					collisionPadding={12}
					className="w-80 gap-0 overflow-hidden border border-border p-0 shadow-xl ring-0"
				>
					{/* Header & overall progress */}
					<div className="border-b border-border bg-muted/30 px-4 py-3.5">
						<div className="flex items-center justify-between gap-2">
							<h3 className="font-heading text-base font-bold tracking-tight text-foreground">
								{copy.title}
							</h3>
							<span className="inline-flex items-center rounded-full bg-primary/12 px-2.5 py-0.5 text-[11px] font-semibold text-primary dark:bg-primary/18">
								{rank}
							</span>
						</div>

						<div className="mt-2.5 flex items-baseline justify-between gap-2 text-xs">
							<span className="font-semibold text-foreground tabular-nums">
								{copy.boopedProgress(boopedCount, totalCount)}{" "}
								<span className="font-normal text-muted-foreground">({percent}%)</span>
							</span>
							<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
								{copy.totalBoops(totalBoops)}
							</span>
						</div>

						<div
							aria-hidden="true"
							className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
						>
							<div
								className="h-full rounded-full bg-primary transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
								style={{ width: `${percent}%` }}
							/>
						</div>
					</div>

					{/* Per-series completion list */}
					<div className="px-3 pt-3 pb-1.5">
						<div className="flex items-baseline justify-between gap-2 px-1.5">
							<span className="text-xs font-semibold text-foreground">{copy.seriesHeading}</span>
							<span className="text-[11px] text-muted-foreground tabular-nums">
								{completedSeriesCount}/{seriesOptions.length} complete
							</span>
						</div>
						<p className="px-1.5 pt-0.5 pb-2 text-[11px] text-muted-foreground">
							{copy.seriesHint}
						</p>
						<div className="catalog-scrollbar max-h-56 scroll-fade-y overflow-y-auto overscroll-contain pr-0.5">
							<ul role="list" className="flex flex-col gap-0.5 pb-2">
								{seriesProgress.map(({ slug, series, count, booped, complete }) => {
									const ratio = count > 0 ? Math.round((booped / count) * 100) : 0;
									return (
										<li key={slug}>
											<button
												type="button"
												onClick={() => {
													setOpen(false);
													onSelectSeries(slug);
												}}
												className="flex w-full flex-col gap-1 rounded-lg px-2 py-1.5 text-left transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none squircle:rounded-xl"
											>
												<div className="flex items-center justify-between gap-2 text-xs">
													<span className="truncate font-medium text-foreground">{series}</span>
													<span
														className={cn(
															"inline-flex shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums",
															complete ? "font-semibold text-primary" : "text-muted-foreground",
														)}
													>
														{complete && <CheckIcon className="size-3" aria-hidden="true" />}
														{booped}/{count}
													</span>
												</div>
												<div
													aria-hidden="true"
													className="h-1 w-full overflow-hidden rounded-full bg-muted"
												>
													<div
														className={cn(
															"h-full rounded-full transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
															complete ? "bg-primary" : "bg-primary/55",
														)}
														style={{ width: `${ratio}%` }}
													/>
												</div>
											</button>
										</li>
									);
								})}
							</ul>
						</div>
					</div>

					{/* Footer — only rendered when progress exists so nothing competes for space */}
					{hasProgress && (
						<div className="flex items-center justify-end border-t border-border bg-muted/20 px-3.5 py-2.5">
							<Button
								type="button"
								variant="ghost"
								size="xs"
								onClick={handleResetClick}
								className={cn(
									"gap-1.5 text-xs transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
									confirmingReset
										? "text-destructive hover:bg-destructive/10 hover:text-destructive"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								<RotateCcwIcon className="size-3" aria-hidden="true" />
								{confirmingReset ? copy.confirmReset : copy.resetProgress}
							</Button>
						</div>
					)}
				</PopoverContent>
			</Popover>
		</div>
	);
}
