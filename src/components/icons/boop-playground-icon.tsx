import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopPlaygroundIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<path d="M4 8V6a2 2 0 0 1 2-2h2" />
			<path d="M16 4h2a2 2 0 0 1 2 2v2" />
			<path d="M20 16v2a2 2 0 0 1-2 2h-2" />
			<path d="M8 20H6a2 2 0 0 1-2-2v-2" />
			<circle cx="12" cy="12" r="3.5" />
			<path d="M12 12h.01" />
		</IconBase>
	);
}
