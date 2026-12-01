"use client";

import { BoopdexIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { GalleryCharacter } from "@/data/characters";
import { getBoopdexRank } from "@/hooks/use-boopdex";
import { useMediaQuery } from "@/hooks/use-media-query";
import { brand } from "@/lib/brand";
import type { SeriesOption } from "@/lib/series";
import { cn } from "@/lib/utils";
import { CheckIcon, RotateCcwIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const copy = brand.boopdex;

type SeriesProgress = SeriesOption & {
	booped: number;
	complete: boolean;
};

function BoopdexBody({
	boopedCount,
	totalCount,
	percent,
	totalBoops,
	rank,
	seriesProgress,
	completedSeriesCount,
	hasProgress,
	confirmingReset,
	onSelectSeries,
	onResetClick,
	variant,
}: {
	boopedCount: number;
	totalCount: number;
	percent: number;
	totalBoops: number;
	rank: string;
	seriesProgress: readonly SeriesProgress[];
	completedSeriesCount: number;
	hasProgress: boolean;
	confirmingReset: boolean;
	onSelectSeries: (slug: string) => void;
	onResetClick: () => void;
	variant: "popover" | "drawer";
}) {
	const isDrawer = variant === "drawer";

	return (
		<>
			{/* Header & overall progress */}
			<div
				className={cn(
					"border-b border-border bg-muted/30",
					isDrawer ? "px-5 py-3.5" : "px-4 py-3.5",
				)}
			>
				{!isDrawer && (
					<div className="flex items-center justify-between gap-2">
						<h3 className="font-heading text-base font-bold tracking-tight text-foreground">
							{copy.title}
						</h3>
						<span className="inline-flex items-center rounded-full bg-primary/12 px-2.5 py-0.5 text-[11px] font-semibold text-primary dark:bg-primary/18">
							{rank}
						</span>
					</div>
				)}

				<div
					className={cn("flex items-baseline justify-between gap-2 text-xs", !isDrawer && "mt-2.5")}
				>
					<span className="font-semibold text-foreground tabular-nums">
						{copy.boopedProgress(boopedCount, totalCount)}{" "}
						<span className="font-normal text-muted-foreground">({percent}%)</span>
					</span>
					<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
						{copy.totalBoops(totalBoops)}
					</span>
				</div>

				<div aria-hidden="true" className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
					<div
						className="h-full rounded-full bg-primary transition-[width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
						style={{ width: `${percent}%` }}
					/>
				</div>
			</div>

			{/* Per-series completion list */}
			<div
				className={cn(
					"flex min-h-0 flex-1 flex-col",
					isDrawer ? "px-3.5 pt-3 pb-2" : "px-3 pt-3 pb-1.5",
				)}
			>
				<div className="flex items-baseline justify-between gap-2 px-1.5">
					<span className="text-xs font-semibold text-foreground">{copy.seriesHeading}</span>
					<span className="text-[11px] text-muted-foreground tabular-nums">
						{completedSeriesCount}/{seriesProgress.length} complete
					</span>
				</div>
				<p className="px-1.5 pt-0.5 pb-2 text-[11px] text-muted-foreground">{copy.seriesHint}</p>
				<div
					className={cn(
						"catalog-scrollbar overflow-y-auto overscroll-contain pr-0.5",
						isDrawer ? "flex-1" : "max-h-56 scroll-fade-y",
					)}
				>
					<ul
						role="list"
						className={cn(
							"flex flex-col gap-0.5",
							isDrawer && !hasProgress ? "pb-[max(0.75rem,env(safe-area-inset-bottom))]" : "pb-2",
						)}
					>
						{seriesProgress.map(({ slug, series, count, booped, complete }) => {
							const ratio = count > 0 ? Math.round((booped / count) * 100) : 0;
							return (
								<li key={slug}>
									<button
										type="button"
										onClick={() => onSelectSeries(slug)}
										className={cn(
											"flex w-full flex-col gap-1 rounded-lg text-left transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none squircle:rounded-xl",
											isDrawer ? "px-2.5 py-2.5 active:bg-accent/70" : "px-2 py-1.5",
										)}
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
				<div
					className={cn(
						"flex shrink-0 items-center justify-end border-t border-border bg-muted/20",
						isDrawer
							? "px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
							: "px-3.5 py-2.5",
					)}
				>
					<Button
						type="button"
						variant="ghost"
						size="xs"
						onClick={onResetClick}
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
		</>
	);
}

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
	const isDesktop = useMediaQuery("(min-width: 640px)");
	const [open, setOpen] = useState(false);
	const [confirmingReset, setConfirmingReset] = useState(false);

	useEffect(() => {
		if (!confirmingReset) return;
		const timer = window.setTimeout(() => setConfirmingReset(false), 3000);
		return () => window.clearTimeout(timer);
	}, [confirmingReset]);

	const boopedCount = useMemo(() => {
		if (boopedIds.size === 0) return 0;
		let matched = 0;
		for (const character of characters) {
			if (boopedIds.has(character.id)) matched += 1;
		}
		return matched;
	}, [characters, boopedIds]);

	const { seriesProgress, completedSeriesCount } = useMemo(() => {
		if (!open) {
			return {
				seriesProgress: [] as SeriesProgress[],
				completedSeriesCount: 0,
			};
		}

		const countsBySeries = new Map<string, number>();
		if (boopedIds.size > 0) {
			for (const character of characters) {
				if (boopedIds.has(character.id)) {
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
			seriesProgress: progress,
			completedSeriesCount: completed,
		};
	}, [open, characters, seriesOptions, boopedIds]);

	const totalCount = characters.length;
	const percent = totalCount > 0 ? Math.round((boopedCount / totalCount) * 100) : 0;
	const rank = getBoopdexRank(boopedCount, totalCount, completedSeriesCount);
	const hasProgress = totalBoops > 0 || boopedCount > 0;

	const handleOpenChange = (nextOpen: boolean) => {
		setOpen(nextOpen);
		if (!nextOpen) setConfirmingReset(false);
	};

	const handleSelectSeries = (slug: string) => {
		handleOpenChange(false);
		onSelectSeries(slug);
	};

	const handleResetClick = () => {
		if (!confirmingReset) {
			setConfirmingReset(true);
			return;
		}
		setConfirmingReset(false);
		onReset();
	};

	const triggerButton = (
		<button
			type="button"
			aria-label={copy.triggerLabel(boopedCount, totalCount)}
			aria-haspopup="dialog"
			aria-expanded={open}
			onClick={!isDesktop ? () => setOpen(true) : undefined}
			className={cn(
				"flex h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none select-none corner-squircle focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 sm:gap-1.5 sm:px-2.5 md:h-8 pointer-fine:hover:bg-muted pointer-fine:hover:text-foreground squircle:rounded-xl",
				open ? "bg-primary/12 text-foreground dark:bg-primary/18" : "text-muted-foreground",
			)}
		>
			<BoopdexIcon aria-hidden="true" className="size-3.5 shrink-0" />
			<span className="font-mono text-[11px] font-normal tabular-nums">
				{boopedCount}/{totalCount}
			</span>
		</button>
	);

	return (
		<>
			<Popover
				open={isDesktop && open}
				onOpenChange={(nextOpen) => {
					if (isDesktop) {
						handleOpenChange(nextOpen);
					}
				}}
			>
				{isDesktop ? (
					<Tooltip>
						<TooltipTrigger asChild>
							<PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
						</TooltipTrigger>
						<TooltipContent side="bottom">
							{copy.triggerLabel(boopedCount, totalCount)}
						</TooltipContent>
					</Tooltip>
				) : (
					triggerButton
				)}
				<PopoverContent
					side="bottom"
					align="end"
					sideOffset={8}
					collisionPadding={12}
					className="w-80 gap-0 overflow-hidden border border-foreground/12 p-0 shadow-xl ring-1 shadow-black/15 ring-black/5 duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] dark:border-white/14 dark:shadow-black/60 dark:ring-white/6 data-open:zoom-in-95 data-closed:zoom-out-95"
				>
					<BoopdexBody
						boopedCount={boopedCount}
						totalCount={totalCount}
						percent={percent}
						totalBoops={totalBoops}
						rank={rank}
						seriesProgress={seriesProgress}
						completedSeriesCount={completedSeriesCount}
						hasProgress={hasProgress}
						confirmingReset={confirmingReset}
						onSelectSeries={handleSelectSeries}
						onResetClick={handleResetClick}
						variant="popover"
					/>
				</PopoverContent>
			</Popover>
			{!isDesktop && (
				<Drawer open={open} onOpenChange={handleOpenChange}>
					<DrawerContent className="max-h-[82dvh] overflow-hidden p-0">
						<DrawerHeader className="flex-row items-center justify-between gap-2 border-b border-border px-5 pt-3 pr-14 pb-3 text-left">
							<DrawerTitle className="font-heading text-lg font-bold tracking-tight">
								{copy.title}
							</DrawerTitle>
							<span className="inline-flex shrink-0 items-center rounded-full bg-primary/12 px-2.5 py-0.5 text-[11px] font-semibold text-primary dark:bg-primary/18">
								{rank}
							</span>
							<DrawerDescription className="sr-only">
								{copy.boopedProgress(boopedCount, totalCount)}
							</DrawerDescription>
						</DrawerHeader>
						<BoopdexBody
							boopedCount={boopedCount}
							totalCount={totalCount}
							percent={percent}
							totalBoops={totalBoops}
							rank={rank}
							seriesProgress={seriesProgress}
							completedSeriesCount={completedSeriesCount}
							hasProgress={hasProgress}
							confirmingReset={confirmingReset}
							onSelectSeries={handleSelectSeries}
							onResetClick={handleResetClick}
							variant="drawer"
						/>
					</DrawerContent>
				</Drawer>
			)}
		</>
	);
}
