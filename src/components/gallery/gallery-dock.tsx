"use client";

import { BoopSurpriseIcon, BoopWaveIcon } from "@/components/icons";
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
import { useMediaQuery } from "@/hooks/use-media-query";
import { brand } from "@/lib/brand";
import type { SeriesOption } from "@/lib/series";
import { cn } from "@/lib/utils";
import { CheckIcon, HeartIcon, ListFilterIcon, PanelBottomCloseIcon, XIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, type Ref, useRef, useState } from "react";

const copy = brand.galleryControls;

function SeriesOptionList({
	seriesOptions,
	totalCount,
	selectedSeriesSlug,
	onSelect,
	variant,
}: {
	seriesOptions: readonly SeriesOption[];
	totalCount: number;
	selectedSeriesSlug: string | null;
	onSelect: (slug: string | null) => void;
	variant: "popover" | "drawer";
}) {
	const listRef = useRef<HTMLDivElement>(null);

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const container = listRef.current;
		if (!container) return;

		const items = Array.from(container.querySelectorAll<HTMLButtonElement>('[role="option"]'));
		if (items.length === 0) return;

		const currentIndex = items.findIndex((item) => item === document.activeElement);
		let nextIndex = -1;

		if (event.key === "ArrowDown") {
			nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
		} else if (event.key === "ArrowUp") {
			nextIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
		} else if (event.key === "Home") {
			nextIndex = 0;
		} else if (event.key === "End") {
			nextIndex = items.length - 1;
		}

		if (nextIndex !== -1) {
			event.preventDefault();
			items[nextIndex]?.focus();
		}
	};

	const isDrawer = variant === "drawer";
	const items: ReadonlyArray<{ slug: string | null; label: string; count: number }> = [
		{ slug: null, label: copy.allSeries, count: totalCount },
		...seriesOptions.map(({ slug, series, count }) => ({ slug, label: series, count })),
	];

	return (
		<div
			ref={listRef}
			role="listbox"
			aria-label={copy.filterSeries}
			onKeyDown={handleKeyDown}
			className={cn(
				"catalog-scrollbar flex flex-col overflow-y-auto overscroll-contain",
				isDrawer
					? "gap-0.5 p-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
					: "max-h-72 scroll-fade-y gap-0.5 pr-1",
			)}
		>
			{items.map(({ slug, label, count }) => {
				const selected = selectedSeriesSlug === slug;
				return (
					<button
						key={slug ?? "all"}
						type="button"
						role="option"
						aria-selected={selected}
						onClick={() => onSelect(slug)}
						className={cn(
							"flex w-full items-center justify-between gap-2 text-left transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none select-none corner-squircle focus-visible:bg-accent focus-visible:text-accent-foreground motion-reduce:transition-none",
							isDrawer
								? "min-h-11 rounded-lg px-3 py-2.5 text-sm active:bg-accent/70 squircle:rounded-xl"
								: "rounded-md px-2 py-1.5 text-xs hover:bg-accent hover:text-accent-foreground squircle:rounded-xl",
							selected
								? "bg-primary/12 font-medium text-foreground dark:bg-primary/18"
								: "text-popover-foreground",
						)}
					>
						<span className="min-w-0 truncate">{label}</span>
						<span className="flex shrink-0 items-center gap-1.5">
							<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
								{count}
							</span>
							<CheckIcon
								aria-hidden="true"
								className={cn(
									"size-3.5 text-primary transition-opacity duration-150 motion-reduce:transition-none",
									selected ? "opacity-100" : "opacity-0",
								)}
							/>
						</span>
					</button>
				);
			})}
		</div>
	);
}

export function GalleryDock({
	seriesOptions,
	totalCount,
	selectedSeriesSlug,
	onSeriesChange,
	favoriteCount,
	favoritesOnly,
	onFavoritesToggle,
	onSurpriseMe,
	onBoopWave,
	trailingSlot,
	onCollapse,
	collapseRef,
}: {
	seriesOptions: readonly SeriesOption[];
	totalCount: number;
	selectedSeriesSlug: string | null;
	onSeriesChange: (slug: string | null) => void;
	favoriteCount: number;
	favoritesOnly: boolean;
	onFavoritesToggle: () => void;
	onSurpriseMe: () => void;
	onBoopWave?: (origin?: { x: number; y: number }) => void;
	trailingSlot?: ReactNode;
	onCollapse?: () => void;
	collapseRef?: Ref<HTMLButtonElement>;
}) {
	const isDesktop = useMediaQuery("(min-width: 640px)");
	const [open, setOpen] = useState(false);

	const isFiltered = selectedSeriesSlug !== null;
	const hasFavorites = favoriteCount > 0;
	const selectedSeries = selectedSeriesSlug
		? seriesOptions.find((option) => option.slug === selectedSeriesSlug)
		: undefined;
	const triggerName = selectedSeries ? selectedSeries.series : copy.allSeries;
	const triggerCount = selectedSeries ? selectedSeries.count : totalCount;

	const handleSelectSeries = (slug: string | null) => {
		onSeriesChange(slug);
		setOpen(false);
	};

	const focusSelectedOption = (event: Event) => {
		const container = event.currentTarget as HTMLElement | null;
		const selectedOption = container?.querySelector<HTMLButtonElement>(
			'[role="option"][aria-selected="true"]',
		);
		if (selectedOption) {
			event.preventDefault();
			selectedOption.focus({ preventScroll: true });
			selectedOption.scrollIntoView({ block: "nearest" });
		}
	};

	const triggerButton = (
		<button
			type="button"
			aria-label={copy.filterSeries}
			aria-haspopup={isDesktop ? "listbox" : "dialog"}
			aria-expanded={open}
			onClick={!isDesktop ? () => setOpen(true) : undefined}
			className={cn(
				"flex h-9 max-w-[min(14.5rem,calc(100vw-15rem))] min-w-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none select-none corner-squircle focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 sm:h-8 pointer-fine:hover:bg-muted pointer-fine:hover:text-foreground squircle:rounded-xl",
				isFiltered || open
					? "bg-primary/12 text-foreground dark:bg-primary/18 pointer-fine:hover:bg-primary/18 dark:pointer-fine:hover:bg-primary/24"
					: "text-muted-foreground",
			)}
		>
			<ListFilterIcon
				aria-hidden="true"
				className={cn("size-3.5 shrink-0", isFiltered && "text-primary")}
			/>
			<span className="min-w-0 truncate">{triggerName}</span>
			{isFiltered && (
				<span className="hidden shrink-0 font-mono text-[11px] font-normal text-muted-foreground tabular-nums sm:inline">
					{triggerCount}
				</span>
			)}
		</button>
	);

	return (
		<div className="flex max-w-full items-center gap-1">
			<Popover
				open={isDesktop && open}
				onOpenChange={(nextOpen) => {
					if (isDesktop) {
						setOpen(nextOpen);
					}
				}}
			>
				{isDesktop ? <PopoverTrigger asChild>{triggerButton}</PopoverTrigger> : triggerButton}
				<PopoverContent
					side="top"
					align="start"
					sideOffset={12}
					collisionPadding={12}
					onOpenAutoFocus={focusSelectedOption}
					className="w-68 max-w-[calc(100vw-1.5rem)] gap-0 border border-foreground/12 p-1.5 shadow-xl ring-1 shadow-black/15 ring-black/5 duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] dark:border-white/14 dark:shadow-black/60 dark:ring-white/6 data-open:zoom-in-95 data-closed:zoom-out-95"
				>
					<SeriesOptionList
						seriesOptions={seriesOptions}
						totalCount={totalCount}
						selectedSeriesSlug={selectedSeriesSlug}
						onSelect={handleSelectSeries}
						variant="popover"
					/>
				</PopoverContent>
			</Popover>
			{isFiltered && (
				<Tooltip>
					<TooltipTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={() => onSeriesChange(null)}
							aria-label={copy.clearSeriesFilter}
							className="size-9 rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.95] motion-reduce:transition-none motion-reduce:active:scale-100 sm:size-8 pointer-fine:hover:text-foreground squircle:rounded-xl"
						>
							<XIcon className="size-3.5" aria-hidden="true" />
						</Button>
					</TooltipTrigger>
					<TooltipContent side="top">{copy.clearSeriesFilter}</TooltipContent>
				</Tooltip>
			)}
			<Tooltip>
				<TooltipTrigger asChild>
					<span className="inline-flex">
						<Button
							type="button"
							variant="ghost"
							aria-pressed={favoritesOnly}
							disabled={!hasFavorites && !favoritesOnly}
							onClick={onFavoritesToggle}
							className={cn(
								"h-9 gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 sm:h-8 squircle:rounded-xl",
								favoritesOnly
									? "bg-primary/12 text-foreground dark:bg-primary/18 pointer-fine:hover:bg-primary/18 dark:pointer-fine:hover:bg-primary/24"
									: "text-muted-foreground pointer-fine:hover:text-foreground",
							)}
						>
							<HeartIcon
								className={cn("size-3.5 shrink-0", favoritesOnly && "fill-current")}
								aria-hidden="true"
							/>
							<span className="hidden sm:inline">{copy.favorites}</span>
							{hasFavorites && (
								<span className="font-mono text-[11px] font-normal text-muted-foreground tabular-nums">
									{favoriteCount}
								</span>
							)}
						</Button>
					</span>
				</TooltipTrigger>
				<TooltipContent side="top">
					{hasFavorites ? copy.favorites : copy.noFavoritesHint}
				</TooltipContent>
			</Tooltip>
			<div aria-hidden="true" className="mx-0.5 h-3.5 w-px shrink-0 bg-border" />
			{trailingSlot}
			<Tooltip>
				<TooltipTrigger asChild>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						onClick={onSurpriseMe}
						aria-label={copy.surpriseMe}
						className="size-9 rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.95] motion-reduce:transition-none motion-reduce:active:scale-100 sm:size-8 pointer-fine:hover:text-foreground squircle:rounded-xl"
					>
						<BoopSurpriseIcon className="size-3.5 shrink-0" aria-hidden="true" />
					</Button>
				</TooltipTrigger>
				<TooltipContent side="top">{copy.surpriseMe}</TooltipContent>
			</Tooltip>
			{onBoopWave && (
				<Tooltip>
					<TooltipTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={(event) => {
								const rect = event.currentTarget.getBoundingClientRect();
								onBoopWave({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
							}}
							aria-label={copy.boopWave}
							className="size-9 rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.95] motion-reduce:transition-none motion-reduce:active:scale-100 sm:size-8 pointer-fine:hover:text-foreground squircle:rounded-xl"
						>
							<BoopWaveIcon className="size-3.5 shrink-0" aria-hidden="true" />
						</Button>
					</TooltipTrigger>
					<TooltipContent side="top">{copy.boopWaveShortcut}</TooltipContent>
				</Tooltip>
			)}
			{onCollapse && (
				<>
					<div aria-hidden="true" className="mx-0.5 h-3.5 w-px shrink-0 bg-border" />
					<Tooltip>
						<TooltipTrigger asChild>
							<Button
								ref={collapseRef}
								type="button"
								variant="ghost"
								size="icon"
								onClick={onCollapse}
								aria-label={copy.hideDock}
								className="size-9 rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.95] motion-reduce:transition-none motion-reduce:active:scale-100 sm:size-8 pointer-fine:hover:text-foreground squircle:rounded-xl"
							>
								<PanelBottomCloseIcon className="size-3.5" aria-hidden="true" />
							</Button>
						</TooltipTrigger>
						<TooltipContent side="top">{copy.hideDock}</TooltipContent>
					</Tooltip>
				</>
			)}
			{!isDesktop && (
				<Drawer open={open} onOpenChange={setOpen}>
					<DrawerContent className="max-h-[75dvh] overflow-hidden p-0">
						<DrawerHeader className="border-b border-border px-5 pt-3 pr-14 pb-3 text-left">
							<DrawerTitle className="font-heading text-lg font-bold tracking-tight">
								{copy.filterSeries}
							</DrawerTitle>
							<DrawerDescription className="sr-only">{copy.filterSeries}</DrawerDescription>
						</DrawerHeader>
						<SeriesOptionList
							seriesOptions={seriesOptions}
							totalCount={totalCount}
							selectedSeriesSlug={selectedSeriesSlug}
							onSelect={handleSelectSeries}
							variant="drawer"
						/>
					</DrawerContent>
				</Drawer>
			)}
		</div>
	);
}
