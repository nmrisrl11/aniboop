import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopOrderCycleIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5" />
			<path d="M20 4v4.5h-4.5" />
			<circle cx="12" cy="12" r="2" />
		</IconBase>
	);
}
