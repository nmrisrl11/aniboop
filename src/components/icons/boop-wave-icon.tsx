import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopWaveIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<circle cx="12" cy="12" r="2" />
			<path d="M13.7 6.8a5.5 5.5 0 0 1 3.5 6.9" />
			<path d="M10.3 17.2a5.5 5.5 0 0 1-3.5-6.9" />
			<path d="M3 9.1a9.5 9.5 0 0 1 11.9-6.1" />
			<path d="M21 14.9a9.5 9.5 0 0 1-11.9 6.1" />
		</IconBase>
	);
}
