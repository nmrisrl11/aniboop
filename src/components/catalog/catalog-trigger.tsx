"use client";

import { Button } from "@/components/ui/button";
import { brand } from "@/lib/brand";
import { cn } from "cn";
import { SearchIcon } from "lucide-react";
import { type ComponentProps, useSyncExternalStore } from "react";

const copy = brand.galleryControls;
const subscribeToPlatform = () => () => {};
const getIsApplePlatform = () =>
	typeof navigator !== "undefined" &&
	/(Mac|iPhone|iPad|iPod)/i.test(navigator.platform || navigator.userAgent);
const getServerIsApplePlatform = () => true;

export function CatalogTrigger({
	characterCount,
	className,
	...props
}: ComponentProps<typeof Button> & { characterCount: number }) {
	const isApple = useSyncExternalStore(
		subscribeToPlatform,
		getIsApplePlatform,
		getServerIsApplePlatform,
	);

	return (
		<Button
			variant="ghost"
			size="sm"
			className={cn(
				"h-9 gap-1.5 rounded-lg border border-border/75 bg-background/70 px-2.5 text-xs font-medium text-foreground shadow-2xs transition-[transform,color,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-border hover:bg-background active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 md:h-8 md:bg-background/60 md:font-normal md:text-muted-foreground md:hover:text-foreground lg:w-64 lg:justify-between lg:gap-2 xl:w-72 squircle:rounded-xl",
				className,
			)}
			aria-label={`${copy.catalog}, ${copy.characterCount(characterCount)}`}
			aria-keyshortcuts="Control+K Meta+K"
			title={copy.catalog}
			{...props}
		>
			<span className="flex min-w-0 items-center gap-1.5 lg:gap-2">
				<SearchIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
				<span className="lg:hidden">{copy.catalog}</span>
				<span className="hidden truncate lg:inline">{copy.searchCharacters(characterCount)}</span>
			</span>
			<kbd
				aria-hidden="true"
				className="hidden h-5 shrink-0 items-center rounded-md border border-border/80 bg-shell px-1.5 font-mono text-[10px] font-medium text-muted-foreground lg:inline-flex"
			>
				{isApple ? "⌘K" : "Ctrl K"}
			</kbd>
		</Button>
	);
}
