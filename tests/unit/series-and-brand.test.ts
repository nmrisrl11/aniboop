import { getSpriteStyle } from "@/components/character/character-details-utils";
import { getCatalogCharacters } from "@/data/characters";
import { brand, getCharacterRequestUrl } from "@/lib/brand";
import { REACTIONS } from "@/lib/mascot-sprites";
import { getCharacterSharePath, getPlaygroundCharacterPath } from "@/lib/search-params";
import { buildSeriesOptions, slugifySeries } from "@/lib/series";
import { describe, expect, it } from "vitest";

describe("series helpers", () => {
	it("slugifies series names consistently (apostrophes, diacritics, punctuation)", () => {
		expect(slugifySeries("Kuroko's Basketball")).toBe("kurokos-basketball");
		expect(slugifySeries("Frieren: Beyond Journey’s End")).toBe("frieren-beyond-journeys-end");
		expect(slugifySeries("SPY × FAMILY")).toBe("spy-family");
		expect(slugifySeries("Pokémon: Indigo League!")).toBe("pokemon-indigo-league");
		expect(slugifySeries("  ---One Piece---  ")).toBe("one-piece");
	});

	it("builds sorted series options with accurate counts and unique slugs", () => {
		const options = buildSeriesOptions(getCatalogCharacters());
		expect(options.length).toBeGreaterThan(0);

		const slugs = new Set<string>();
		let totalCount = 0;
		for (let i = 0; i < options.length; i++) {
			const option = options[i];
			expect(option.slug.length).toBeGreaterThan(0);
			expect(slugs.has(option.slug), `duplicate series slug: ${option.slug}`).toBe(false);
			slugs.add(option.slug);
			expect(option.count).toBeGreaterThan(0);
			totalCount += option.count;

			if (i > 0) {
				expect(options[i - 1].series.localeCompare(option.series)).toBeLessThanOrEqual(0);
			}
		}

		expect(totalCount).toBe(getCatalogCharacters().length);
	});
});

describe("sprite coordinates and reactions", () => {
	it("defines 9 unique reaction expressions", () => {
		expect(REACTIONS).toHaveLength(9);
		expect(new Set(REACTIONS).size).toBe(9);
	});

	it("maps 3x3 sprite cell indices 0..8 to exact CSS background positions", () => {
		const expectedPositions = [
			"0% 0%",
			"50% 0%",
			"100% 0%",
			"0% 50%",
			"50% 50%",
			"100% 50%",
			"0% 100%",
			"50% 100%",
			"100% 100%",
		];

		for (let cell = 0; cell < 9; cell++) {
			const style = getSpriteStyle("/mascots/gallery-sheets/naruto-directions.webp", cell);
			expect(style).toEqual({
				backgroundImage: 'url("/mascots/gallery-sheets/naruto-directions.webp")',
				backgroundPosition: expectedPositions[cell],
				backgroundSize: "300% 300%",
			});
		}
	});
});

describe("brand and search-param URL builders", () => {
	it("builds character request issue URLs with or without a query", () => {
		expect(getCharacterRequestUrl()).toBe(
			`${brand.repositoryUrl}/issues/new?template=character-request.yml`,
		);
		expect(getCharacterRequestUrl("   ")).toBe(
			`${brand.repositoryUrl}/issues/new?template=character-request.yml`,
		);

		const withQuery = new URL(getCharacterRequestUrl("  Gojo & Geto  "));
		expect(withQuery.searchParams.get("template")).toBe("character-request.yml");
		expect(withQuery.searchParams.get("title")).toBe("Character request: Gojo & Geto");
		expect(withQuery.searchParams.get("character")).toBe("Gojo & Geto");
	});

	it("encodes character share and playground paths", () => {
		expect(getCharacterSharePath("naruto")).toBe("/?character=naruto");
		expect(getCharacterSharePath("a b&c")).toBe("/?character=a%20b%26c");
		expect(getPlaygroundCharacterPath("luffy")).toBe("/playground?character=luffy");
		expect(getPlaygroundCharacterPath("a/b")).toBe("/playground?character=a%2Fb");
	});
});
