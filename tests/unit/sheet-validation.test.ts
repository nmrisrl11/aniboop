import { validateSpriteSheet } from "@/lib/sheet-validation";
import { describe, expect, it } from "vitest";

describe("validateSpriteSheet", () => {
	it("returns no issues for a valid 1080×1080 transparent sheet", () => {
		expect(validateSpriteSheet({ width: 1080, height: 1080, hasTransparency: true })).toEqual([]);
	});

	it("flags non-square and non-divisible-by-3 dimensions", () => {
		const issues = validateSpriteSheet({ width: 500, height: 400, hasTransparency: true });
		expect(issues.map((issue) => issue.code)).toEqual(["non-square", "not-divisible-by-3"]);
	});

	it("flags low-res sheets under 360px and info-notes huge sheets over 2048px", () => {
		const small = validateSpriteSheet({ width: 300, height: 300, hasTransparency: true });
		expect(small.map((issue) => issue.code)).toEqual(["low-res"]);

		const huge = validateSpriteSheet({ width: 3000, height: 3000, hasTransparency: true });
		expect(huge.map((issue) => issue.code)).toEqual(["high-res"]);
		expect(huge[0]?.severity).toBe("info");
	});

	it("flags opaque sheets only when hasTransparency is explicitly false", () => {
		const opaque = validateSpriteSheet({ width: 1080, height: 1080, hasTransparency: false });
		expect(opaque.map((issue) => issue.code)).toEqual(["opaque"]);

		const skipped = validateSpriteSheet({ width: 1080, height: 1080, hasTransparency: null });
		expect(skipped).toEqual([]);
	});
});
