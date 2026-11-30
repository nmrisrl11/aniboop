"use client";

import * as React from "react";
import { cn } from "cn";
import { Select as SelectPrimitive } from "radix-ui";
import { ChevronDownIcon, CheckIcon, ChevronUpIcon } from "lucide-react";

type SelectTouchGuardContextValue = {
	setTriggerNode: (node: HTMLButtonElement | null) => void;
	consumeSuppressedClick: () => boolean;
	handleOutsideTouchPointerDown: (clientX: number, clientY: number) => void;
};

const SelectTouchGuardContext = React.createContext<SelectTouchGuardContextValue | null>(null);

function Select({ ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
	const triggerNodeRef = React.useRef<HTMLButtonElement | null>(null);
	const suppressedUntilRef = React.useRef(0);

	const setTriggerNode = React.useCallback((node: HTMLButtonElement | null) => {
		triggerNodeRef.current = node;
	}, []);

	const consumeSuppressedClick = React.useCallback(() => {
		if (performance.now() <= suppressedUntilRef.current) {
			suppressedUntilRef.current = 0;
			return true;
		}
		return false;
	}, []);

	const handleOutsideTouchPointerDown = React.useCallback((clientX: number, clientY: number) => {
		const trigger = triggerNodeRef.current;
		if (!trigger) return;
		const rect = trigger.getBoundingClientRect();
		if (
			clientX >= rect.left &&
			clientX <= rect.right &&
			clientY >= rect.top &&
			clientY <= rect.bottom
		) {
			suppressedUntilRef.current = performance.now() + 400;
		}
	}, []);

	const guard = React.useMemo(
		() => ({ setTriggerNode, consumeSuppressedClick, handleOutsideTouchPointerDown }),
		[setTriggerNode, consumeSuppressedClick, handleOutsideTouchPointerDown],
	);

	return (
		<SelectTouchGuardContext.Provider value={guard}>
			<SelectPrimitive.Root data-slot="select" {...props} />
		</SelectTouchGuardContext.Provider>
	);
}

function SelectGroup({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Group>) {
	return (
		<SelectPrimitive.Group
			data-slot="select-group"
			className={cn("scroll-my-1 p-1", className)}
			{...props}
		/>
	);
}

function SelectValue({ ...props }: React.ComponentProps<typeof SelectPrimitive.Value>) {
	return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function SelectTrigger({
	className,
	size = "default",
	children,
	ref,
	onClick,
	...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
	size?: "sm" | "default";
}) {
	const guard = React.useContext(SelectTouchGuardContext);
	const composedRef = React.useCallback(
		(node: HTMLButtonElement | null) => {
			guard?.setTriggerNode(node);
			if (typeof ref === "function") {
				ref(node);
			} else if (ref) {
				ref.current = node;
			}
		},
		[guard, ref],
	);

	return (
		<SelectPrimitive.Trigger
			ref={composedRef}
			data-slot="select-trigger"
			data-size={size}
			className={cn(
				"flex w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none corner-squircle focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid squircle:rounded-2xl data-[size=sm]:squircle:rounded-xl [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			onClick={(event) => {
				if (guard?.consumeSuppressedClick()) {
					event.preventDefault();
					return;
				}
				onClick?.(event);
			}}
			{...props}
		>
			{children}
			<SelectPrimitive.Icon asChild>
				<ChevronDownIcon
					aria-hidden="true"
					className="pointer-events-none size-4 text-muted-foreground"
				/>
			</SelectPrimitive.Icon>
		</SelectPrimitive.Trigger>
	);
}

function SelectContent({
	className,
	children,
	position = "item-aligned",
	align = "center",
	onPointerDownOutside,
	...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
	const guard = React.useContext(SelectTouchGuardContext);

	return (
		<SelectPrimitive.Portal>
			<SelectPrimitive.Content
				data-slot="select-content"
				data-align-trigger={position === "item-aligned"}
				className={cn(
					"relative z-50 max-h-(--radix-select-content-available-height) min-w-36 origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-xl bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] corner-squircle data-[align-trigger=true]:animate-none motion-reduce:animate-none data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 squircle:rounded-3xl",
					position === "popper" &&
						"data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1 data-open:zoom-in-95 data-closed:zoom-out-95",
					className,
				)}
				position={position}
				align={align}
				onPointerDownOutside={(event) => {
					const originalEvent = event.detail.originalEvent;
					if (guard && originalEvent.pointerType !== "mouse") {
						guard.handleOutsideTouchPointerDown(originalEvent.clientX, originalEvent.clientY);
					}
					onPointerDownOutside?.(event);
				}}
				{...props}
			>
				<SelectScrollUpButton />
				<SelectPrimitive.Viewport
					data-position={position}
					className="data-[position=popper]:h-(--radix-select-trigger-height) data-[position=popper]:w-full data-[position=popper]:min-w-(--radix-select-trigger-width)"
				>
					{children}
				</SelectPrimitive.Viewport>
				<SelectScrollDownButton />
			</SelectPrimitive.Content>
		</SelectPrimitive.Portal>
	);
}

function SelectItem({
	className,
	children,
	...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
	return (
		<SelectPrimitive.Item
			data-slot="select-item"
			className={cn(
				"relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none corner-squircle focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 squircle:rounded-xl [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
				className,
			)}
			{...props}
		>
			<span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
				<SelectPrimitive.ItemIndicator>
					<CheckIcon aria-hidden="true" className="pointer-events-none" />
				</SelectPrimitive.ItemIndicator>
			</span>
			<SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
		</SelectPrimitive.Item>
	);
}

function SelectScrollUpButton({
	className,
	...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
	return (
		<SelectPrimitive.ScrollUpButton
			data-slot="select-scroll-up-button"
			className={cn(
				"z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			<ChevronUpIcon aria-hidden="true" />
		</SelectPrimitive.ScrollUpButton>
	);
}

function SelectScrollDownButton({
	className,
	...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
	return (
		<SelectPrimitive.ScrollDownButton
			data-slot="select-scroll-down-button"
			className={cn(
				"z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			<ChevronDownIcon aria-hidden="true" />
		</SelectPrimitive.ScrollDownButton>
	);
}

function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
	return (
		<SelectPrimitive.Label
			data-slot="select-label"
			className={cn("px-1.5 py-1 text-xs font-medium text-muted-foreground", className)}
			{...props}
		/>
	);
}

function SelectSeparator({
	className,
	...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
	return (
		<SelectPrimitive.Separator
			data-slot="select-separator"
			className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
			{...props}
		/>
	);
}

export {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectSeparator,
	SelectTrigger,
	SelectValue,
};
