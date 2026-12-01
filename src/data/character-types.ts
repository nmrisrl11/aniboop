import { getGalleryAssetUrls } from "@/lib/assets";

export type CatalogCharacter = {
	id: string;
	name: string;
	series: string;
	v?: string;
};

export type GalleryCharacter = CatalogCharacter & {
	preview: string;
	galleryDirections: string;
	reactions: string;
};

export function resolveGalleryCharacters(entries: readonly CatalogCharacter[]): GalleryCharacter[] {
	return entries.map((character) => ({
		...character,
		...getGalleryAssetUrls(character.id, character.v),
	}));
}
