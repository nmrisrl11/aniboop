import { BOOPDEX_STORAGE_KEY, getBoopdexRank, useBoopdex } from "@/hooks/use-boopdex";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

describe("useBoopdex", () => {
	afterEach(() => {
		localStorage.clear();
		window.dispatchEvent(new StorageEvent("storage", { key: BOOPDEX_STORAGE_KEY }));
	});

	it("starts empty and records unique boopedIds while incrementing totalBoops", () => {
		const { result } = renderHook(() => useBoopdex());
		expect(result.current.totalBoops).toBe(0);
		expect(result.current.boopedIds.size).toBe(0);

		act(() => {
			result.current.recordBoop("naruto");
			result.current.recordBoop("naruto");
			result.current.recordBoop("luffy");
		});

		expect(result.current.totalBoops).toBe(3);
		expect(result.current.boopedIds.size).toBe(2);
		expect(result.current.boopedIds.has("naruto")).toBe(true);
		expect(result.current.boopedIds.has("luffy")).toBe(true);

		const stored = JSON.parse(localStorage.getItem(BOOPDEX_STORAGE_KEY) ?? "{}") as {
			totalBoops: number;
			boopedIds: string[];
		};
		expect(stored.totalBoops).toBe(3);
		expect(stored.boopedIds).toEqual(["naruto", "luffy"]);
	});

	it("resets progress and removes localStorage entry", () => {
		const { result } = renderHook(() => useBoopdex());

		act(() => {
			result.current.recordBoop("goku");
		});
		expect(result.current.totalBoops).toBe(1);

		act(() => {
			result.current.resetBoopdex();
		});
		expect(result.current.totalBoops).toBe(0);
		expect(result.current.boopedIds.size).toBe(0);
		expect(localStorage.getItem(BOOPDEX_STORAGE_KEY)).toBeNull();
	});

	it("falls back safely on corrupted localStorage data", () => {
		localStorage.setItem(BOOPDEX_STORAGE_KEY, "{not-valid-json");
		window.dispatchEvent(new StorageEvent("storage", { key: BOOPDEX_STORAGE_KEY }));

		const { result } = renderHook(() => useBoopdex());
		expect(result.current.totalBoops).toBe(0);
		expect(result.current.boopedIds.size).toBe(0);
	});

	it("derives expected Boopdex ranks", () => {
		expect(getBoopdexRank(0, 229, 0)).toBe("Ready to boop");
		expect(getBoopdexRank(1, 229, 0)).toBe("First Boop");
		expect(getBoopdexRank(5, 229, 0)).toBe("Boop Apprentice");
		expect(getBoopdexRank(8, 229, 1)).toBe("Series Sweeper");
		expect(getBoopdexRank(50, 229, 2)).toBe("Boop Veteran");
		expect(getBoopdexRank(100, 229, 5)).toBe("Boop Master");
		expect(getBoopdexRank(229, 229, 28)).toBe("Boopdex Complete");
	});
});
