"use client";

import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer";
import { brand } from "@/lib/brand";
import type { ReactNode } from "react";

const copy = brand.galleryControls;

export function CatalogDrawer({
	open,
	onOpenChange,
	trigger,
	countLabel,
	boopdexLabel,
	children,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	trigger?: ReactNode;
	countLabel: string;
	boopdexLabel?: string;
	children: ReactNode;
}) {
	return (
		<Drawer open={open} onOpenChange={onOpenChange}>
			{trigger && <DrawerTrigger asChild>{trigger}</DrawerTrigger>}
			<DrawerContent className="max-h-[88dvh] overflow-hidden p-0">
				<DrawerHeader className="px-4 pt-3 pr-14 pb-2 sm:px-6 sm:pr-14">
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
						<DrawerTitle>{copy.catalog}</DrawerTitle>
						<span
							role="status"
							aria-atomic="true"
							className="inline-flex items-center gap-2 rounded-full bg-muted px-2.5 py-1 text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums"
						>
							<span>{countLabel}</span>
							{boopdexLabel && (
								<>
									<span aria-hidden="true" className="h-3 w-px bg-border" />
									<span className="font-semibold text-primary">{boopdexLabel}</span>
								</>
							)}
						</span>
					</div>
					<DrawerDescription>{copy.catalogDescription}</DrawerDescription>
				</DrawerHeader>
				{children}
			</DrawerContent>
		</Drawer>
	);
}
