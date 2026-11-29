import {
	getItemIndexForPosition,
	getPositionForItemIndex,
} from "@/components/gallery/thiings-grid";
import { describe, expect, it } from "vitest";

describe("ThiingsGrid spiral coordinate bijection", () => {
	it("maps index 0 and negative indices to the origin without -0", () => {
		const origin = getPositionForItemIndex(0);
		expect(origin).toEqual({ x: 0, y: 0 });
		expect(Object.is(origin.x, -0)).toBe(false);
		expect(Object.is(origin.y, -0)).toBe(false);
		expect(getPositionForItemIndex(-5)).toEqual({ x: 0, y: 0 });
	});

	it("inverts getItemIndexForPosition exactly for indices 0..1000", () => {
		for (let index = 0; index <= 1000; index++) {
			const pos = getPositionForItemIndex(index);
			expect(Object.is(pos.x, -0)).toBe(false);
			expect(Object.is(pos.y, -0)).toBe(false);
			expect(getItemIndexForPosition(pos.x, pos.y)).toBe(index);
		}
	});
});
