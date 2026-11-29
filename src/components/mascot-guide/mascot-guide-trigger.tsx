"use client";

import { Button } from "@/components/ui/button";
import { brand } from "@/lib/brand";
import { cn } from "cn";
import { Code2Icon } from "lucide-react";
import type { ComponentProps } from "react";

const copy = brand.componentGuide;

export function MascotGuideTrigger({ className, ...props }: ComponentProps<typeof Button>) {
	return (
		<Button
			variant="ghost"
			size="default"
			aria-label={copy.trigger}
			className={cn(
				"h-8 gap-1.5 px-2.5 text-xs font-medium text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
				className,
			)}
			{...props}
		>
			<Code2Icon className="size-3.5 shrink-0" aria-hidden="true" />
			<span className="flex-1 text-left">{copy.trigger}</span>
		</Button>
	);
}
