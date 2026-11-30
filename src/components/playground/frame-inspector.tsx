"use client";

import { BoopDirectionsIcon, BoopReactionsIcon } from "@/components/icons";
import type { LockedMascotFrame } from "@/components/mascot/mascot";
import { DIRECTIONS, REACTIONS, type Reaction } from "@/lib/mascot-sprites";
import { cn } from "@/lib/utils";

type FrameInspectorProps = {
	directionsUrl: string | null;
	reactionsUrl: string | null;
	lockedFrame: LockedMascotFrame | null;
	onSelectDirection: (cell: number) => void;
	onSelectReaction: (reaction: Reaction) => void;
};

function cellBackgroundStyle(sheetUrl: string, cell: number) {
	return {
		backgroundImage: `url(${JSON.stringify(sheetUrl)})`,
		backgroundPosition: `${(cell % 3) * 50}% ${Math.floor(cell / 3) * 50}%`,
		backgroundSize: "300% 300%",
	} as const;
}

export function FrameInspector({
	directionsUrl,
	reactionsUrl,
	lockedFrame,
	onSelectDirection,
	onSelectReaction,
}: FrameInspectorProps) {
	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
			{/* Directions 3×3 grid */}
			<div className="rounded-xl border border-border bg-muted/20 p-3 corner-squircle squircle:rounded-3xl">
				<div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
					<span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
						<BoopDirectionsIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
						Directions
					</span>
					<span className="font-mono text-[11px] text-muted-foreground">
						{directionsUrl ? "3 × 3 gaze" : "Not loaded"}
					</span>
				</div>

				<div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Directions frames">
					{DIRECTIONS.map((direction, cell) => {
						const isActive = lockedFrame?.sheet === "directions" && lockedFrame.cell === cell;

						return (
							<button
								key={direction}
								type="button"
								disabled={!directionsUrl}
								aria-pressed={isActive}
								aria-label={`Inspect direction: ${direction}`}
								onClick={() => onSelectDirection(cell)}
								className={cn(
									"group flex flex-col items-center gap-1 rounded-lg border p-1.5 text-center transition-[border-color,background-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl",
									isActive
										? "border-primary bg-primary/10 ring-2 ring-primary/25"
										: "border-border/80 bg-card hover:border-primary/40 hover:bg-muted/40",
								)}
							>
								<span
									aria-hidden="true"
									className="block size-10 shrink-0 bg-no-repeat"
									style={directionsUrl ? cellBackgroundStyle(directionsUrl, cell) : undefined}
								/>
								<span className="w-full truncate font-mono text-[10px] leading-tight text-muted-foreground group-hover:text-foreground">
									{direction}
								</span>
							</button>
						);
					})}
				</div>
			</div>

			{/* Reactions 3×3 grid */}
			<div className="rounded-xl border border-border bg-muted/20 p-3 corner-squircle squircle:rounded-3xl">
				<div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
					<span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
						<BoopReactionsIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
						Reactions
					</span>
					<span className="font-mono text-[11px] text-muted-foreground">
						{reactionsUrl ? "3 × 3 boop" : "Not loaded"}
					</span>
				</div>

				<div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Reactions frames">
					{REACTIONS.map((reaction, cell) => {
						const isActive =
							lockedFrame?.sheet === "reactions" && lockedFrame.reaction === reaction;

						return (
							<button
								key={reaction}
								type="button"
								disabled={!reactionsUrl}
								aria-pressed={isActive}
								aria-label={`Inspect reaction: ${reaction}`}
								onClick={() => onSelectReaction(reaction)}
								className={cn(
									"group flex flex-col items-center gap-1 rounded-lg border p-1.5 text-center transition-[border-color,background-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl",
									isActive
										? "border-primary bg-primary/10 ring-2 ring-primary/25"
										: "border-border/80 bg-card hover:border-primary/40 hover:bg-muted/40",
								)}
							>
								<span
									aria-hidden="true"
									className="block size-10 shrink-0 bg-no-repeat"
									style={reactionsUrl ? cellBackgroundStyle(reactionsUrl, cell) : undefined}
								/>
								<span className="w-full truncate font-mono text-[10px] leading-tight text-muted-foreground group-hover:text-foreground">
									{reaction}
								</span>
							</button>
						);
					})}
				</div>
			</div>
		</div>
	);
}
