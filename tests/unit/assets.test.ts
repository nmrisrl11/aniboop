import { afterEach, describe, expect, it, vi } from "vitest";

async function loadAssetsModule() {
	vi.resetModules();
	return import("@/lib/assets");
}

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("mascot asset URLs", () => {
	it("falls back to local /mascots paths when R2 env vars are unset", async () => {
		vi.stubEnv("NEXT_PUBLIC_R2_ASSETS_URL", "");
		vi.stubEnv("NEXT_PUBLIC_R2_URL", "");

		const { R2_ASSETS_ORIGIN, getGalleryAssetUrls, getMascotAssetUrl } = await loadAssetsModule();

		expect(R2_ASSETS_ORIGIN).toBe("");
		expect(getGalleryAssetUrls("naruto", "4b8a459d")).toEqual({
			preview: "/mascots/previews/naruto.webp?v=4b8a459d",
			galleryDirections: "/mascots/gallery-sheets/naruto-directions.webp?v=4b8a459d",
			reactions: "/mascots/gallery-sheets/naruto-reactions.webp?v=4b8a459d",
		});

		const hd = getMascotAssetUrl({
			id: "naruto",
			type: "directions",
			quality: "1080",
			format: "webp",
			version: "4b8a459d",
			fallbackUrl: "/mascots/gallery-sheets/naruto-directions.webp?v=4b8a459d",
		});
		expect(hd).toEqual({
			url: "/mascots/gallery-sheets/naruto-directions.webp?v=4b8a459d",
			filename: "naruto-directions.webp",
			isR2: false,
			dimensions: "1080 × 1080",
		});
	});

	it("uses R2 origin, strips trailing slashes, and appends ?v cache busting", async () => {
		vi.stubEnv("NEXT_PUBLIC_R2_ASSETS_URL", "https://aniboop-assets.example.dev///");
		vi.stubEnv("NEXT_PUBLIC_R2_URL", "");

		const { R2_ASSETS_ORIGIN, getGalleryAssetUrls, getMascotAssetUrl } = await loadAssetsModule();

		expect(R2_ASSETS_ORIGIN).toBe("https://aniboop-assets.example.dev");
		expect(getGalleryAssetUrls("luffy", "92fe2b0e")).toEqual({
			preview: "https://aniboop-assets.example.dev/previews/luffy.webp?v=92fe2b0e",
			galleryDirections:
				"https://aniboop-assets.example.dev/gallery-sheets/luffy-directions.webp?v=92fe2b0e",
			reactions:
				"https://aniboop-assets.example.dev/gallery-sheets/luffy-reactions.webp?v=92fe2b0e",
		});

		expect(getGalleryAssetUrls("luffy")).toEqual({
			preview: "https://aniboop-assets.example.dev/previews/luffy.webp",
			galleryDirections: "https://aniboop-assets.example.dev/gallery-sheets/luffy-directions.webp",
			reactions: "https://aniboop-assets.example.dev/gallery-sheets/luffy-reactions.webp",
		});

		const hdPng = getMascotAssetUrl({
			id: "luffy",
			type: "reactions",
			quality: "1080",
			format: "png",
			version: "92fe2b0e",
			fallbackUrl:
				"https://aniboop-assets.example.dev/gallery-sheets/luffy-reactions.webp?v=92fe2b0e",
		});
		expect(hdPng).toEqual({
			url: "https://aniboop-assets.example.dev/sheets/luffy-reactions.webp?v=92fe2b0e",
			filename: "luffy-reactions.png",
			isR2: true,
			dimensions: "1080 × 1080",
		});

		const webPng = getMascotAssetUrl({
			id: "luffy",
			type: "directions",
			quality: "504",
			format: "png",
			version: "92fe2b0e",
			fallbackUrl:
				"https://aniboop-assets.example.dev/gallery-sheets/luffy-directions.webp?v=92fe2b0e",
		});
		expect(webPng).toEqual({
			url: "https://aniboop-assets.example.dev/gallery-sheets/luffy-directions.webp?v=92fe2b0e",
			filename: "luffy-directions-504.png",
			isR2: true,
			dimensions: "504 × 504",
		});

		const preview = getMascotAssetUrl({
			id: "luffy",
			type: "preview",
			quality: "1080",
			format: "webp",
			fallbackUrl: "https://aniboop-assets.example.dev/previews/luffy.webp",
		});
		expect(preview).toEqual({
			url: "https://aniboop-assets.example.dev/previews/luffy.webp",
			filename: "luffy.webp",
			isR2: true,
			dimensions: "248 × 248",
		});
	});
});
