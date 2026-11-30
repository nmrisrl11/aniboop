import {
	computeDistanceField,
	findAlphaBounds,
	getStickerFilename,
	STICKER_POSES,
} from "@/lib/sticker-generator";
import { describe, expect, it } from "vitest";

describe("sticker-generator", () => {
	it("exposes 10 canonical sticker poses starting with neutral", () => {
		expect(STICKER_POSES).toHaveLength(10);
		expect(STICKER_POSES[0]).toEqual({
			id: "neutral",
			label: "Neutral",
			sheet: "directions",
			cell: 4,
		});
		expect(STICKER_POSES.slice(1).map((pose) => pose.id)).toEqual([
			"blink",
			"heart",
			"sparkle",
			"surprised",
			"wink",
			"bashful",
			"sleepy",
			"dizzy",
			"delighted",
		]);
	});

	it("formats sticker filenames cleanly", () => {
		expect(getStickerFilename("naruto", "neutral")).toBe("naruto-neutral-sticker.png");
		expect(getStickerFilename("naruto", "heart")).toBe("naruto-heart-sticker.png");
	});

	it("finds tight alpha bounds and ignores pixels below threshold", () => {
		const width = 10;
		const height = 10;
		const empty = new Uint8ClampedArray(width * height);
		expect(findAlphaBounds(empty, width, height)).toBeNull();

		const alpha = new Uint8ClampedArray(width * height);
		// Stray faint pixel below threshold (24)
		alpha[0] = 10;
		// Visible 3x4 rectangle from (2,3) to (4,6)
		for (let y = 3; y <= 6; y++) {
			for (let x = 2; x <= 4; x++) {
				alpha[y * width + x] = 255;
			}
		}
		expect(findAlphaBounds(alpha, width, height)).toEqual({
			left: 2,
			top: 3,
			right: 5,
			bottom: 7,
		});
	});

	it("computes exact 2D Euclidean distances for die-cut border generation", () => {
		const width = 7;
		const height = 7;
		const alpha = new Uint8ClampedArray(width * height);
		// Single opaque pixel at center (3, 3)
		alpha[3 * width + 3] = 255;

		const dist = computeDistanceField(alpha, width, height);
		expect(dist[3 * width + 3]).toBe(0);
		expect(dist[3 * width + 4]).toBeCloseTo(1, 5);
		expect(dist[2 * width + 3]).toBeCloseTo(1, 5);
		expect(dist[4 * width + 4]).toBeCloseTo(Math.SQRT2, 5);
		expect(dist[0]).toBeCloseTo(Math.hypot(3, 3), 5);
	});
});
