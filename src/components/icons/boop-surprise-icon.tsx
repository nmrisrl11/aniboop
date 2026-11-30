import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopSurpriseIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<circle cx="12" cy="12" r="9" />
			<path d="M3.2 13.5c5.2-2 12.4-2 17.6 0" />
			<path d="M12 7.5h.01" />
			<path d="M8.5 16.5a5.5 5.5 0 0 0 7 0" />
		</IconBase>
	);
}
