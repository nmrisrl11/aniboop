import { readFileSync } from "node:fs";
import path from "node:path";
import { getCatalogCharacters, resolveGalleryCharacters } from "@/data/characters";
import { SERIES_CATALOGS } from "@/data/characters/index";
import { describe, expect, it } from "vitest";

const HASH_PATTERN = /^[0-9a-f]{8}$/;

describe("character catalog", () => {
	const catalog = getCatalogCharacters();

	it("interleaves characters round-robin across series catalogs", () => {
		const expectedTotal = SERIES_CATALOGS.reduce((sum, group) => sum + group.characters.length, 0);
		expect(catalog).toHaveLength(expectedTotal);

		// First slice should match the first character of every non-empty series in order
		const firstWave = SERIES_CATALOGS.filter((g) => g.characters.length > 0).map(
			(g) => g.characters[0]?.id,
		);
		expect(catalog.slice(0, firstWave.length).map((c) => c.id)).toEqual(firstWave);

		// Second slice should match the second character of every series with >= 2 characters
		const secondWave = SERIES_CATALOGS.filter((g) => g.characters.length > 1).map(
			(g) => g.characters[1]?.id,
		);
		expect(
			catalog.slice(firstWave.length, firstWave.length + secondWave.length).map((c) => c.id),
		).toEqual(secondWave);
	});

	it("has globally unique character IDs, non-empty names/series, and valid 8-char content hashes", () => {
		const seenIds = new Set<string>();

		for (const character of catalog) {
			expect(character.id.trim().length, `empty id for ${character.name}`).toBeGreaterThan(0);
			expect(seenIds.has(character.id), `duplicate character id: ${character.id}`).toBe(false);
			seenIds.add(character.id);

			expect(character.name.trim().length, `empty name for ${character.id}`).toBeGreaterThan(0);
			expect(character.series.trim().length, `empty series for ${character.id}`).toBeGreaterThan(0);
			expect(character.v, `missing or invalid v hash for ${character.id}`).toMatch(HASH_PATTERN);
		}
	});

	it("resolves gallery character asset URLs for every catalog entry", () => {
		const resolved = resolveGalleryCharacters(catalog.slice(0, 5));
		expect(resolved).toHaveLength(5);

		for (const entry of resolved) {
			expect(entry.preview).toContain(`/previews/${entry.id}.webp`);
			expect(entry.galleryDirections).toContain(`/gallery-sheets/${entry.id}-directions.webp`);
			expect(entry.reactions).toContain(`/gallery-sheets/${entry.id}-reactions.webp`);
			if (entry.v) {
				expect(entry.preview).toContain(`?v=${entry.v}`);
			}
		}
	});

	it("keeps README.md character/series totals and featured preview hashes in sync", () => {
		const readmePath = path.resolve(process.cwd(), "README.md");
		const readme = readFileSync(readmePath, "utf8");

		expect(readme).toContain(
			`**${catalog.length} chibi characters across ${SERIES_CATALOGS.length} anime series**`,
		);
		expect(readme).toContain(`any of the ${SERIES_CATALOGS.length} anime series`);

		const byId = new Map(catalog.map((c) => [c.id, c]));
		const featuredMatches = [
			...readme.matchAll(/\/previews\/([a-z0-9-]+)\.webp\?v=([0-9a-f]{8})/g),
		];
		expect(featuredMatches.length).toBeGreaterThan(0);

		for (const match of featuredMatches) {
			const id = match[1];
			const hash = match[2];
			const character = byId.get(id);
			expect(character, `README featured character "${id}" not found in catalog`).toBeDefined();
			expect(hash, `README preview hash mismatch for "${id}"`).toBe(character?.v);
		}
	});
});
