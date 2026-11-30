import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { Volume2Icon, VolumeXIcon } from "lucide-react";

export function ReactionSoundToggle({
	enabled,
	onToggle,
	className,
	showLabel = false,
}: {
	enabled: boolean;
	onToggle: () => void;
	className?: string;
	showLabel?: boolean;
}) {
	const { reactionSound, soundOn, soundOff } = brand.galleryControls;
	const Icon = enabled ? Volume2Icon : VolumeXIcon;

	const button = (
		<Button
			type="button"
			variant="ghost"
			size={showLabel ? "default" : "icon"}
			className={cn(
				!showLabel &&
					"size-8 rounded-lg text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.95] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl",
				className,
			)}
			aria-label={reactionSound}
			aria-pressed={enabled}
			onClick={onToggle}
		>
			<Icon
				aria-hidden="true"
				className={showLabel ? "size-4 shrink-0 text-muted-foreground" : "size-3.5 shrink-0"}
			/>
			{showLabel && (
				<>
					<span className="flex-1 text-left">{reactionSound}</span>
					<span aria-hidden="true" className="text-xs text-muted-foreground">
						{enabled ? soundOn : soundOff}
					</span>
				</>
			)}
		</Button>
	);

	if (showLabel) {
		return button;
	}

	return (
		<Tooltip>
			<TooltipTrigger asChild>{button}</TooltipTrigger>
			<TooltipContent side="bottom">
				{reactionSound}: {enabled ? soundOn : soundOff}
			</TooltipContent>
		</Tooltip>
	);
}
