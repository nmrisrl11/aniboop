import type { ComponentProps, ReactElement, ReactNode } from "react";

export interface AniBoopIconProps extends ComponentProps<"svg"> {
	size?: number | string;
	color?: string;
	strokeWidth?: number | string;
	absoluteStrokeWidth?: boolean;
}

export type AniBoopIcon = (props: AniBoopIconProps) => ReactElement;

interface IconBaseProps extends AniBoopIconProps {
	children: ReactNode;
}

export function IconBase({
	size = 24,
	color = "currentColor",
	strokeWidth = 2,
	absoluteStrokeWidth = false,
	children,
	...props
}: IconBaseProps) {
	const computedStrokeWidth = absoluteStrokeWidth
		? (Number(strokeWidth) * 24) / Number(size)
		: strokeWidth;

	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke={color}
			strokeWidth={computedStrokeWidth}
			strokeLinecap="round"
			strokeLinejoin="round"
			{...props}
		>
			{children}
		</svg>
	);
}
