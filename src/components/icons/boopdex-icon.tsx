import { IconBase, type AniBoopIconProps } from "./icon-base";

export function BoopdexIcon(props: AniBoopIconProps) {
	return (
		<IconBase {...props}>
			<rect x="3.5" y="2" width="17" height="20" rx="3" />
			<path d="M7.5 2v20" />
			<circle cx="14" cy="12" r="3.25" />
			<path d="M14 12h.01" />
		</IconBase>
	);
}
