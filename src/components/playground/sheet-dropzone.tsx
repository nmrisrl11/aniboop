"use client";

import type { AniBoopIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { brand } from "@/lib/brand";
import { validateSpriteSheet } from "@/lib/sheet-validation";
import { cn } from "@/lib/utils";
import {
	AlertTriangleIcon,
	CheckCircle2Icon,
	InfoIcon,
	UploadIcon,
	XIcon,
	type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { useId, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";

export type UploadedSheet = {
	url: string;
	name: string;
	width: number;
	height: number;
	hasTransparency?: boolean | null;
};

type SheetDropzoneProps = {
	label: string;
	hint: string;
	icon: LucideIcon | AniBoopIcon;
	sheet: UploadedSheet | null;
	error: string | null;
	onFilesSelected: (files: FileList | File[]) => void;
	onRemove: () => void;
};

const ACCEPTED_TYPES = "image/png,image/webp,image/jpeg,image/avif";
const copy = brand.playground;

export function SheetDropzone({
	label,
	hint,
	icon: Icon,
	sheet,
	error,
	onFilesSelected,
	onRemove,
}: SheetDropzoneProps) {
	const inputId = useId();
	const inputRef = useRef<HTMLInputElement>(null);
	const dragDepth = useRef(0);
	const [isDragging, setIsDragging] = useState(false);

	const issues = useMemo(
		() =>
			sheet
				? validateSpriteSheet({
						width: sheet.width,
						height: sheet.height,
						hasTransparency: sheet.hasTransparency,
					})
				: [],
		[sheet],
	);
	const hasWarnings = issues.some((issue) => issue.severity === "warning");

	function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
		const files = event.target.files;
		if (files && files.length > 0) {
			onFilesSelected(files);
		}
		event.target.value = "";
	}

	function handleDragEnter(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		event.stopPropagation();
		dragDepth.current += 1;
		setIsDragging(true);
	}

	function handleDragOver(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		event.stopPropagation();
		event.dataTransfer.dropEffect = "copy";
	}

	function handleDragLeave(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		event.stopPropagation();
		dragDepth.current = Math.max(0, dragDepth.current - 1);
		if (dragDepth.current === 0) {
			setIsDragging(false);
		}
	}

	function handleDrop(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		event.stopPropagation();
		dragDepth.current = 0;
		setIsDragging(false);
		if (event.dataTransfer.files.length > 0) {
			onFilesSelected(event.dataTransfer.files);
		}
	}

	return (
		<div
			onDragEnter={handleDragEnter}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onDrop={handleDrop}
			className={cn(
				"rounded-xl border p-3 transition-[border-color,background-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle motion-reduce:transition-none squircle:rounded-3xl",
				isDragging
					? "border-primary bg-primary/8 ring-2 ring-primary/25"
					: error
						? "border-destructive/60 bg-destructive/5"
						: sheet
							? "border-border bg-muted/35"
							: "border-dashed border-input/70 bg-muted/20",
			)}
		>
			<input
				ref={inputRef}
				id={inputId}
				type="file"
				accept={ACCEPTED_TYPES}
				multiple
				onChange={handleInputChange}
				className="sr-only"
			/>

			{sheet ? (
				<div className="flex items-center gap-3">
					<div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border/80 bg-background corner-squircle squircle:rounded-xl">
						<Image
							src={sheet.url}
							alt={`${label} sheet preview`}
							width={56}
							height={56}
							unoptimized
							className="size-full object-contain"
							draggable={false}
						/>
					</div>

					<div className="min-w-0 flex-1">
						<div className="flex items-center gap-1.5">
							{hasWarnings ? (
								<AlertTriangleIcon
									className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
									aria-hidden="true"
								/>
							) : (
								<CheckCircle2Icon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
							)}
							<span className="text-xs font-semibold text-foreground">{label}</span>
							<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
								{sheet.width}×{sheet.height}
							</span>
						</div>
						<Tooltip>
							<TooltipTrigger asChild>
								<p className="mt-0.5 truncate text-xs text-muted-foreground">{sheet.name}</p>
							</TooltipTrigger>
							<TooltipContent side="top">{sheet.name}</TooltipContent>
						</Tooltip>
						<div className="mt-1.5 flex flex-wrap items-center gap-1.5">
							<Button
								type="button"
								variant="outline"
								size="xs"
								onClick={() => inputRef.current?.click()}
								className="transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
							>
								<UploadIcon className="size-3" aria-hidden="true" />
								{copy.replaceSheet}
							</Button>

							{issues.length > 0 && (
								<Popover>
									<PopoverTrigger asChild>
										<button
											type="button"
											aria-label={`${label} sheet validation: ${issues.length} ${issues.length === 1 ? "issue" : "issues"}`}
											className={cn(
												"inline-flex h-6 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-[transform,color,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl",
												hasWarnings
													? "border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300"
													: "border-border bg-muted/60 text-muted-foreground hover:text-foreground",
											)}
										>
											{hasWarnings ? (
												<AlertTriangleIcon className="size-3 shrink-0" aria-hidden="true" />
											) : (
												<InfoIcon className="size-3 shrink-0" aria-hidden="true" />
											)}
											<span className="tabular-nums">
												{issues.length} {issues.length === 1 ? "issue" : "issues"}
											</span>
										</button>
									</PopoverTrigger>
									<PopoverContent align="start" side="bottom" sideOffset={6} className="w-72 p-3">
										<div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2">
											<span className="text-xs font-semibold text-foreground">
												{label} sheet checks
											</span>
											<span className="font-mono text-[11px] text-muted-foreground tabular-nums">
												{sheet.width}×{sheet.height}
											</span>
										</div>
										<ul role="status" className="flex flex-col gap-2">
											{issues.map((issue) => (
												<li
													key={issue.code}
													className={cn(
														"flex items-start gap-2 text-xs leading-snug",
														issue.severity === "warning"
															? "text-amber-700 dark:text-amber-300"
															: "text-muted-foreground",
													)}
												>
													{issue.severity === "warning" ? (
														<AlertTriangleIcon
															className="mt-0.5 size-3.5 shrink-0"
															aria-hidden="true"
														/>
													) : (
														<InfoIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
													)}
													<span>{issue.message}</span>
												</li>
											))}
										</ul>
									</PopoverContent>
								</Popover>
							)}
						</div>
					</div>

					<Tooltip>
						<TooltipTrigger asChild>
							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								onClick={onRemove}
								aria-label={`${copy.removeSheet} ${label}`}
								className="self-start text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground active:scale-[0.95] motion-reduce:transition-none motion-reduce:active:scale-100"
							>
								<XIcon className="size-4" aria-hidden="true" />
							</Button>
						</TooltipTrigger>
						<TooltipContent side="top">{copy.removeSheet}</TooltipContent>
					</Tooltip>
				</div>
			) : (
				<label
					htmlFor={inputId}
					className={cn(
						"group flex cursor-pointer items-center gap-3 rounded-lg p-1.5 transition-[transform,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle focus-within:ring-3 focus-within:ring-ring active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100 squircle:rounded-xl",
						isDragging ? "text-primary" : "text-muted-foreground hover:text-foreground",
					)}
				>
					<span
						className={cn(
							"flex size-11 shrink-0 items-center justify-center rounded-lg border transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle motion-reduce:transition-none squircle:rounded-xl",
							isDragging
								? "border-primary/40 bg-primary/15 text-primary"
								: "border-border bg-card text-muted-foreground group-hover:border-primary/40 group-hover:text-primary",
						)}
					>
						{isDragging ? (
							<UploadIcon className="size-4.5" aria-hidden="true" />
						) : (
							<Icon className="size-4.5" aria-hidden="true" />
						)}
					</span>
					<span className="min-w-0 flex-1">
						<span className="flex items-center justify-between gap-2">
							<span className="text-sm font-semibold text-foreground">{label}</span>
							<span className="text-[11px] font-medium text-primary">
								{isDragging ? copy.dropActive : copy.dropPrompt}
							</span>
						</span>
						<span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>
					</span>
				</label>
			)}

			{error && (
				<p role="alert" className="mt-2 flex items-start gap-1.5 px-1 text-xs text-destructive">
					<AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
					<span>{error}</span>
				</p>
			)}
		</div>
	);
}
