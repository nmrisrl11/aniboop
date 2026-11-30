import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopDirectionsIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<circle cx="12" cy="12" r="3" />
			<path d="M12 12h.01" />
			<path d="M9.5 5.5 12 3l2.5 2.5" />
			<path d="M9.5 18.5 12 21l2.5-2.5" />
			<path d="M5.5 9.5 3 12l2.5 2.5" />
			<path d="M18.5 9.5 21 12l-2.5 2.5" />
		</IconBase>
	);
}
