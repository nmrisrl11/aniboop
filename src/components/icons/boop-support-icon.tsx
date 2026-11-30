import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopSupportIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<path d="M12 21c-4.3-2.7-7-5.2-7-8.2a3.8 3.8 0 0 1 7-2 3.8 3.8 0 0 1 7 2c0 3-2.7 5.5-7 8.2Z" />
			<path d="M12 2.5v2" />
			<path d="M5.5 5l1.4 1.4" />
			<path d="M18.5 5l-1.4 1.4" />
		</IconBase>
	);
}
