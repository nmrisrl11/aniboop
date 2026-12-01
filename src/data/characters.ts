import type { CatalogCharacter } from "./character-types";
import { SERIES_CATALOGS, type SeriesCatalog } from "./characters/index";

export {
	resolveGalleryCharacters,
	type CatalogCharacter,
	type GalleryCharacter,
} from "./character-types";

function interleaveSeriesCatalogs(groups: readonly SeriesCatalog[]): CatalogCharacter[] {
	const result: CatalogCharacter[] = [];
	const maxLength = Math.max(0, ...groups.map((group) => group.characters.length));

	for (let index = 0; index < maxLength; index++) {
		for (const group of groups) {
			const character = group.characters[index];
			if (character) {
				result.push({
					...character,
					series: group.series,
				});
			}
		}
	}

	return result;
}

const catalog: readonly CatalogCharacter[] = interleaveSeriesCatalogs(SERIES_CATALOGS);

export function getCatalogCharacters(): readonly CatalogCharacter[] {
	return catalog;
}
