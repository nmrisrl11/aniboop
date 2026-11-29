"use client";

import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMediaQuery } from "@/hooks/use-media-query";
import { brand } from "@/lib/brand";
import type { SeriesOption } from "@/lib/series";
import { cn } from "@/lib/utils";
import {
	CheckIcon,
	ChevronDownIcon,
	DicesIcon,
	HeartIcon,
	ListFilterIcon,
	XIcon,
} from "lucide-react";
import { type KeyboardEvent, useRef, useState } from "react";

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
}: {
	seriesOptions: readonly SeriesOption[];
	totalCount: number;
	selectedSeriesSlug: string | null;
	onSeriesChange: (slug: string | null) => void;
	favoriteCount: number;
	favoritesOnly: boolean;
	onFavoritesToggle: () => void;
	onSurpriseMe: () => void;
}) {
	const isDesktop = useMediaQuery("(min-width: 640px)");
	const [open, setOpen] = useState(false);

	const isFiltered = selectedSeriesSlug !== null;
	const hasFavorites = favoriteCount > 0;
	const selectedSeries = selectedSeriesSlug
		? seriesOptions.find((option) => option.slug === selectedSeriesSlug)
		: undefined;
	const triggerLabel = selectedSeries
		? `${selectedSeries.series} (${selectedSeries.count})`
		: `${copy.allSeries} (${totalCount})`;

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
			className="flex h-9 max-w-[min(14.5rem,calc(100vw-11rem))] min-w-0 items-center gap-2 rounded-lg bg-transparent pr-2.5 pl-1.5 text-xs font-medium text-foreground transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none select-none corner-squircle hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl"
		>
			<span
				aria-hidden="true"
				className={cn(
					"flex size-6 shrink-0 items-center justify-center rounded-md transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle motion-reduce:transition-none squircle:rounded-full",
					isFiltered
						? "bg-primary text-primary-foreground"
						: "bg-primary/12 text-primary dark:bg-primary/18",
				)}
			>
				<ListFilterIcon className="size-3.5" />
			</span>
			<span className="min-w-0 truncate">{triggerLabel}</span>
			<ChevronDownIcon
				aria-hidden="true"
				className={cn(
					"size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
					open && "rotate-180",
				)}
			/>
		</button>
	);

	return (
		<div className="pointer-events-none fixed inset-x-0 bottom-5 z-10 flex justify-center px-4 sm:bottom-6">
			<Popover
				open={isDesktop && open}
				onOpenChange={(nextOpen) => {
					if (isDesktop) {
						setOpen(nextOpen);
					}
				}}
			>
				<PopoverAnchor asChild>
					<div className="pointer-events-auto flex max-w-full items-center gap-1 rounded-xl border border-foreground/12 bg-popover p-1.5 shadow-xl ring-1 shadow-black/15 ring-black/5 corner-squircle dark:border-white/14 dark:shadow-black/60 dark:ring-white/6 squircle:rounded-3xl">
						{isDesktop ? <PopoverTrigger asChild>{triggerButton}</PopoverTrigger> : triggerButton}
						{isFiltered && (
							<Button
								type="button"
								variant="ghost"
								size="icon"
								onClick={() => onSeriesChange(null)}
								aria-label={copy.clearSeriesFilter}
								title={copy.clearSeriesFilter}
								className="size-9 rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.95] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl"
							>
								<XIcon className="size-3.5" aria-hidden="true" />
							</Button>
						)}
						<div aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-border" />
						<Button
							type="button"
							variant="ghost"
							aria-pressed={favoritesOnly}
							disabled={!hasFavorites && !favoritesOnly}
							onClick={onFavoritesToggle}
							title={hasFavorites ? copy.favorites : copy.noFavoritesHint}
							className={cn(
								"h-9 gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl",
								favoritesOnly
									? "bg-primary/12 text-foreground hover:bg-primary/18 dark:bg-primary/18 dark:hover:bg-primary/24"
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							<HeartIcon
								className={cn("size-3.5", hasFavorites && "fill-rose-500 text-rose-500")}
								aria-hidden="true"
							/>
							<span className="hidden sm:inline">{copy.favorites}</span>
							{hasFavorites && (
								<span className="font-mono text-[11px] tabular-nums">{favoriteCount}</span>
							)}
						</Button>
						<div aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-border" />
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={onSurpriseMe}
							aria-label={copy.surpriseMe}
							title={copy.surpriseMe}
							className="size-9 rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl"
						>
							<DicesIcon className="size-4" aria-hidden="true" />
						</Button>
					</div>
				</PopoverAnchor>
				<PopoverContent
					side="top"
					align="center"
					sideOffset={10}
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
