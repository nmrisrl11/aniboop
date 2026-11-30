import { BoopPlaygroundIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import Link from "next/link";

const copy = brand.playground;

export function PlaygroundLink({ className }: { className?: string }) {
	return (
		<Button
			asChild
			variant="ghost"
			size="default"
			className={cn(
				"h-8 gap-1.5 px-2.5 text-xs font-medium text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
				className,
			)}
		>
			<Link href="/playground" title={copy.heading}>
				<BoopPlaygroundIcon className="size-3.5 shrink-0" aria-hidden="true" />
				<span className="flex-1 text-left">{copy.trigger}</span>
			</Link>
		</Button>
	);
}
