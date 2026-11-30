import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopOrderRandomIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<path d="M3 17h3.2a4 4 0 0 0 3.2-1.6l5.2-6.8A4 4 0 0 1 17.8 7H21" />
			<path d="M3 7h3.2a4 4 0 0 1 3.2 1.6l1.1 1.4" />
			<path d="M13.5 14l1.1 1.4a4 4 0 0 0 3.2 1.6H21" />
			<path d="m18 4 3 3-3 3" />
			<path d="m18 14 3 3-3 3" />
		</IconBase>
	);
}
