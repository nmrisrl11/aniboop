"use client";

import type { BoopOrder } from "@/components/mascot/mascot";
import { Button } from "@/components/ui/button";
import {
	CodeBlock,
	CodeBlockActions,
	CodeBlockContent,
	CodeBlockCopyButton,
	CodeBlockHeader,
	CodeBlockLine,
	CodeBlockTitle,
} from "@/components/ui/code-block";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useDownload } from "@/hooks/use-download";
import { useHighlightedCode } from "@/hooks/use-highlighted-code";
import { trackAnalytics } from "@/lib/analytics";
import {
	buildMascotSnippet,
	DEFAULT_SNIPPET_PAYOFFS,
	SNIPPET_SIZE_PRESETS,
} from "@/lib/mascot-snippet";
import { REACTIONS, type Reaction } from "@/lib/mascot-sprites";
import { cn } from "@/lib/utils";
import { DownloadIcon, FileCodeIcon, RotateCcwIcon, Volume2Icon } from "lucide-react";
import { useCallback, useMemo } from "react";

type SnippetGeneratorProps = {
	directionsName: string | null;
	reactionsName: string | null;
	label: string;
	mode: BoopOrder;
	size: number;
	onSizeChange: (size: number) => void;
	payoffs: readonly Reaction[];
	onPayoffsChange: (next: Reaction[]) => void;
	pinchReaction: Reaction;
	onPinchReactionChange: (next: Reaction) => void;
	releaseReaction: Reaction;
	onReleaseReactionChange: (next: Reaction) => void;
	includeSoundCallback: boolean;
	onIncludeSoundCallbackChange: (next: boolean) => void;
};

export function SnippetGenerator({
	directionsName,
	reactionsName,
	label,
	mode,
	size,
	onSizeChange,
	payoffs,
	onPayoffsChange,
	pinchReaction,
	onPinchReactionChange,
	releaseReaction,
	onReleaseReactionChange,
	includeSoundCallback,
	onIncludeSoundCallbackChange,
}: SnippetGeneratorProps) {
	const { downloadText } = useDownload();

	const snippet = useMemo(
		() =>
			buildMascotSnippet({
				directionsName,
				reactionsName,
				label,
				size,
				mode,
				payoffs,
				pinchReaction,
				releaseReaction,
				includeSoundCallback,
			}),
		[
			directionsName,
			reactionsName,
			label,
			size,
			mode,
			payoffs,
			pinchReaction,
			releaseReaction,
			includeSoundCallback,
		],
	);

	const lines = useHighlightedCode(snippet);

	const handleTogglePayoff = useCallback(
		(reaction: Reaction) => {
			if (payoffs.includes(reaction)) {
				if (payoffs.length <= 1) return;
				onPayoffsChange(payoffs.filter((item) => item !== reaction));
			} else {
				onPayoffsChange([...payoffs, reaction]);
			}
		},
		[payoffs, onPayoffsChange],
	);

	const handleDownloadComponent = useCallback(async () => {
		const { MASCOT_SOURCE_CODE } = await import("@/components/mascot-guide/mascot-source");
		downloadText(MASCOT_SOURCE_CODE, "mascot.tsx", "text/typescript");
		trackAnalytics({ event: "aniboop_component_download" });
	}, [downloadText]);

	const isDefaultPayoffs =
		payoffs.length === DEFAULT_SNIPPET_PAYOFFS.length &&
		payoffs.every((item, index) => item === DEFAULT_SNIPPET_PAYOFFS[index]);

	return (
		<div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,18.5rem)_1fr]">
			{/* Left column: grouped prop configuration */}
			<div className="flex flex-col divide-y divide-border/70 rounded-xl border border-border bg-muted/20 p-3.5 corner-squircle squircle:rounded-3xl">
				{/* Group 1: Display */}
				<div className="flex flex-col gap-2 pb-3.5">
					<div className="flex items-center justify-between gap-2">
						<span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
							Display size
						</span>
						<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
							{size} px
						</span>
					</div>
					<div
						role="group"
						aria-label="Snippet mascot size"
						className="grid h-8 grid-cols-3 gap-0.5 rounded-lg border border-border bg-muted/45 p-0.5 corner-squircle squircle:rounded-xl"
					>
						{SNIPPET_SIZE_PRESETS.map((preset) => (
							<button
								key={preset}
								type="button"
								aria-pressed={size === preset}
								onClick={() => onSizeChange(preset)}
								className={cn(
									"h-full rounded-md font-mono text-xs tabular-nums transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-lg",
									size === preset
										? "bg-card font-semibold text-foreground shadow-2xs ring-1 ring-border/70"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								{preset}
							</button>
						))}
					</div>
				</div>

				{/* Group 2: Gesture reactions */}
				<div className="flex flex-col gap-2.5 py-3.5">
					<span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
						Gesture reactions
					</span>
					<div className="grid grid-cols-2 gap-2">
						<div className="flex flex-col gap-1">
							<label
								htmlFor="snippet-pinch-reaction"
								className="text-[11px] font-medium text-muted-foreground"
							>
								Hold / pinch
							</label>
							<Select
								value={pinchReaction}
								onValueChange={(value) => onPinchReactionChange(value as Reaction)}
							>
								<SelectTrigger
									id="snippet-pinch-reaction"
									size="sm"
									className="w-full bg-card font-mono text-xs"
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper" align="start" sideOffset={4}>
									<SelectGroup>
										{REACTIONS.map((item) => (
											<SelectItem key={item} value={item} className="font-mono text-xs">
												{item}
											</SelectItem>
										))}
									</SelectGroup>
								</SelectContent>
							</Select>
						</div>

						<div className="flex flex-col gap-1">
							<label
								htmlFor="snippet-release-reaction"
								className="text-[11px] font-medium text-muted-foreground"
							>
								Release
							</label>
							<Select
								value={releaseReaction}
								onValueChange={(value) => onReleaseReactionChange(value as Reaction)}
							>
								<SelectTrigger
									id="snippet-release-reaction"
									size="sm"
									className="w-full bg-card font-mono text-xs"
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper" align="start" sideOffset={4}>
									<SelectGroup>
										{REACTIONS.map((item) => (
											<SelectItem key={item} value={item} className="font-mono text-xs">
												{item}
											</SelectItem>
										))}
									</SelectGroup>
								</SelectContent>
							</Select>
						</div>
					</div>

					{mode === "escalate" && (
						<div className="flex flex-col gap-1.5 pt-1">
							<div className="flex items-center justify-between gap-2">
								<span className="text-[11px] font-medium text-muted-foreground">
									Build up payoffs
								</span>
								{!isDefaultPayoffs && (
									<button
										type="button"
										onClick={() => onPayoffsChange([...DEFAULT_SNIPPET_PAYOFFS])}
										className="inline-flex items-center gap-1 rounded-xs text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
									>
										<RotateCcwIcon className="size-3" aria-hidden="true" />
										Reset
									</button>
								)}
							</div>
							<div
								className="flex flex-wrap gap-1"
								role="group"
								aria-label="Build up reaction pool"
							>
								{REACTIONS.map((reaction) => {
									const active = payoffs.includes(reaction);
									return (
										<button
											key={reaction}
											type="button"
											aria-pressed={active}
											onClick={() => handleTogglePayoff(reaction)}
											className={cn(
												"rounded-full border px-2 py-0.5 font-mono text-[10px] transition-[transform,border-color,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100",
												active
													? "border-primary bg-primary/12 font-medium text-foreground"
													: "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
											)}
										>
											{reaction}
										</button>
									);
								})}
							</div>
						</div>
					)}
				</div>

				{/* Group 3: Events */}
				<div className="pt-3.5">
					<button
						type="button"
						role="switch"
						aria-checked={includeSoundCallback}
						onClick={() => onIncludeSoundCallbackChange(!includeSoundCallback)}
						className="group flex w-full items-center justify-between gap-3 rounded-lg px-1 py-0.5 text-left transition-[transform,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl"
					>
						<span className="flex min-w-0 items-center gap-2">
							<span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground corner-squircle group-hover:text-foreground squircle:rounded-xl">
								<Volume2Icon className="size-3.5" aria-hidden="true" />
							</span>
							<span className="min-w-0">
								<span className="block font-mono text-xs font-medium text-foreground">onReact</span>
								<span className="block truncate text-[11px] text-muted-foreground">
									Include reaction callback
								</span>
							</span>
						</span>
						<span
							aria-hidden="true"
							className={cn(
								"relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
								includeSoundCallback ? "border-primary bg-primary" : "border-border bg-muted",
							)}
						>
							<span
								className={cn(
									"block size-3.5 rounded-full bg-background shadow-2xs transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
									includeSoundCallback ? "translate-x-4.25" : "translate-x-0.5",
								)}
							/>
						</span>
					</button>
				</div>
			</div>

			{/* Right column: syntax-highlighted snippet */}
			<CodeBlock size="sm" className="h-full border-border bg-background">
				<CodeBlockHeader>
					<CodeBlockTitle className="text-muted-foreground">
						<FileCodeIcon aria-hidden="true" />
						MascotDemo.tsx
					</CodeBlockTitle>
					<CodeBlockActions>
						<Button
							type="button"
							variant="ghost"
							size="xs"
							onClick={() => void handleDownloadComponent()}
							className="text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
						>
							<DownloadIcon className="size-3" aria-hidden="true" />
							mascot.tsx
						</Button>
						<CodeBlockCopyButton value={snippet} />
					</CodeBlockActions>
				</CodeBlockHeader>
				<CodeBlockContent wrap lineNumbers aria-label="Generated Mascot React snippet">
					{lines.map((line, index) => (
						<CodeBlockLine key={index}>{line}</CodeBlockLine>
					))}
				</CodeBlockContent>
			</CodeBlock>
		</div>
	);
}
