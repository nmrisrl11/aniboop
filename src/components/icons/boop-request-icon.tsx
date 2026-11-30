import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopRequestIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<path d="M17.5 12.5A7.5 7.5 0 1 1 11.5 5.1" />
			<path d="M8.5 13h.01" />
			<path d="M13.5 13h.01" />
			<path d="M9.5 16c.8.7 2.2.7 3 0" />
			<path d="M18 3v6" />
			<path d="M15 6h6" />
		</IconBase>
	);
}
