import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopReactionsIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<path d="M18.6 10.6A8 8 0 1 1 13.4 5.4" />
			<path d="M7.5 12.8c.5-.9 1.5-.9 2 0" />
			<path d="M12.5 12.8c.5-.9 1.5-.9 2 0" />
			<path d="M9.5 16.2c.8.8 2.2.8 3 0" />
			<path d="M17.5 3.5l-.6 2.2" />
			<path d="M21 7l-2.2.6" />
		</IconBase>
	);
}
