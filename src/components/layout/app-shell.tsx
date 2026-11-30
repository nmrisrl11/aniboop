import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ChevronUpIcon } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";

type AppShellProps = {
	header?: ReactNode;
	footer?: ReactNode;
	bottomNotch?: ReactNode;
	bottomNotchCollapsed?: boolean;
	bottomNotchHasActiveFilter?: boolean;
	bottomNotchExpandLabel?: string;
	onBottomNotchExpand?: () => void;
	bottomNotchExpandRef?: Ref<HTMLButtonElement>;
	locked?: boolean;
	className?: string;
	mainClassName?: string;
	children: ReactNode;
} & Omit<ComponentPropsWithoutRef<"main">, "children" | "className">;

function NotchFilletSvg({
	side,
	radius,
	className,
}: {
	side: "left" | "right";
	radius: 12 | 16;
	className?: string;
}) {
	const strokeRadius = radius - 0.5;
	return (
		<svg
			aria-hidden="true"
			viewBox={`0 0 ${radius} ${radius}`}
			className={cn(
				"pointer-events-none absolute bottom-0",
				radius === 12 ? "size-3" : "size-4",
				side === "left" ? "right-full" : "left-full -scale-x-100",
				className,
			)}
		>
			<path
				d={`M 0 ${radius} A ${radius} ${radius} 0 0 0 ${radius} 0 L ${radius} ${radius} Z`}
				className="fill-shell"
			/>
			<path
				d={`M 0 ${strokeRadius} A ${strokeRadius} ${strokeRadius} 0 0 0 ${strokeRadius} 0`}
				fill="none"
				strokeWidth="1"
				className="stroke-border/80 dark:stroke-border"
			/>
		</svg>
	);
}

function NotchFillet({
	side,
	compact = false,
	responsive = false,
}: {
	side: "left" | "right";
	compact?: boolean;
	responsive?: boolean;
}) {
	if (compact) {
		return <NotchFilletSvg side={side} radius={12} />;
	}
	if (responsive) {
		return (
			<>
				<NotchFilletSvg side={side} radius={12} className="sm:hidden" />
				<NotchFilletSvg side={side} radius={16} className="hidden sm:block" />
			</>
		);
	}
	return <NotchFilletSvg side={side} radius={16} />;
}

export function AppShell({
	header,
	footer,
	bottomNotch,
	bottomNotchCollapsed = false,
	bottomNotchHasActiveFilter = false,
	bottomNotchExpandLabel = "Show controls",
	onBottomNotchExpand,
	bottomNotchExpandRef,
	locked = false,
	className,
	mainClassName,
	children,
	...mainProps
}: AppShellProps) {
	return (
		<div
			className={cn(
				"relative flex flex-col bg-shell",
				locked ? "h-dvh overflow-hidden" : "min-h-dvh",
				className,
			)}
		>
			{header}
			<div
				className={cn(
					"relative mx-2 flex min-h-0 flex-1 flex-col sm:mx-3",
					!header && "mt-2 sm:mt-3",
					!footer && "mb-[max(0.5rem,env(safe-area-inset-bottom))] sm:mb-3",
				)}
			>
				<main
					className={cn(
						"aniboop-canvas-surface relative flex-1 rounded-xl border border-border/80 shadow-xs corner-squircle sm:rounded-2xl dark:border-border squircle:rounded-2xl sm:squircle:rounded-[32px]",
						locked ? "overflow-hidden" : "overflow-clip",
						mainClassName,
					)}
					{...mainProps}
				>
					{children}
				</main>
				{bottomNotch && (
					<div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 overflow-hidden px-4 pt-2 sm:px-12">
						<div
							inert={bottomNotchCollapsed || undefined}
							className={cn(
								"flex origin-bottom justify-center transition-[transform,opacity] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:transition-opacity motion-reduce:delay-0 motion-reduce:duration-150",
								bottomNotchCollapsed
									? "translate-y-full scale-[0.98] opacity-0 delay-0 duration-150"
									: "translate-y-0 scale-100 opacity-100 delay-75 duration-220",
							)}
						>
							<div
								className={cn(
									"relative flex max-w-full items-center rounded-t-xl border-x border-t border-border/80 bg-shell px-1.5 pt-1.5 pb-1 select-none corner-squircle sm:rounded-t-2xl sm:px-2 dark:border-border squircle:rounded-t-2xl sm:squircle:rounded-t-3xl",
									bottomNotchCollapsed ? "pointer-events-none" : "pointer-events-auto",
								)}
							>
								<NotchFillet side="left" responsive />
								{bottomNotch}
								<NotchFillet side="right" responsive />
							</div>
						</div>
						{onBottomNotchExpand && (
							<div
								inert={!bottomNotchCollapsed || undefined}
								className={cn(
									"absolute inset-x-0 bottom-0 flex origin-bottom justify-center transition-[transform,opacity] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:transition-opacity motion-reduce:delay-0 motion-reduce:duration-150",
									bottomNotchCollapsed
										? "translate-y-0 scale-100 opacity-100 delay-75 duration-220"
										: "translate-y-full scale-[0.98] opacity-0 delay-0 duration-150",
								)}
							>
								<Tooltip>
									<TooltipTrigger asChild>
										<button
											ref={bottomNotchExpandRef}
											type="button"
											onClick={onBottomNotchExpand}
											aria-label={bottomNotchExpandLabel}
											aria-expanded={!bottomNotchCollapsed}
											className={cn(
												"group relative flex h-6 items-center justify-center gap-1.5 rounded-t-xl border-x border-t border-border/80 bg-shell px-3.5 text-muted-foreground transition-[transform,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none select-none corner-squircle hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 active:scale-[0.96] motion-reduce:transition-colors motion-reduce:active:scale-100 dark:border-border squircle:rounded-t-2xl",
												bottomNotchCollapsed ? "pointer-events-auto" : "pointer-events-none",
											)}
										>
											<NotchFillet side="left" compact />
											{bottomNotchHasActiveFilter && (
												<span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
											)}
											<ChevronUpIcon
												className="size-3.5 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 motion-reduce:[@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0"
												aria-hidden="true"
											/>
											<NotchFillet side="right" compact />
										</button>
									</TooltipTrigger>
									<TooltipContent side="top">{bottomNotchExpandLabel}</TooltipContent>
								</Tooltip>
							</div>
						)}
					</div>
				)}
			</div>
			{footer}
		</div>
	);
}
