import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

async function loadFavoritesHook() {
	vi.resetModules();
	return import("@/hooks/use-favorites");
}

describe("useFavorites", () => {
	it("persists toggled favorites in localStorage and removes the key when emptied", async () => {
		const { FAVORITES_STORAGE_KEY, useFavorites } = await loadFavoritesHook();
		const { result } = renderHook(() => useFavorites());

		expect(result.current.favoriteIds.size).toBe(0);

		act(() => {
			result.current.toggleFavorite("naruto");
		});
		expect([...result.current.favoriteIds]).toEqual(["naruto"]);
		expect(localStorage.getItem(FAVORITES_STORAGE_KEY)).toBe(JSON.stringify(["naruto"]));

		act(() => {
			result.current.toggleFavorite("luffy");
		});
		expect([...result.current.favoriteIds]).toEqual(["naruto", "luffy"]);

		act(() => {
			result.current.toggleFavorite("naruto");
			result.current.toggleFavorite("luffy");
		});
		expect(result.current.favoriteIds.size).toBe(0);
		expect(localStorage.getItem(FAVORITES_STORAGE_KEY)).toBeNull();
	});

	it("falls back safely on corrupted or non-array localStorage data and filters invalid items", async () => {
		const { FAVORITES_STORAGE_KEY, useFavorites } = await loadFavoritesHook();

		localStorage.setItem(FAVORITES_STORAGE_KEY, "{not-valid-json");
		const corrupted = renderHook(() => useFavorites());
		expect(corrupted.result.current.favoriteIds.size).toBe(0);
		corrupted.unmount();

		localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify({ id: "naruto" }));
		const nonArray = renderHook(() => useFavorites());
		expect(nonArray.result.current.favoriteIds.size).toBe(0);
		nonArray.unmount();

		localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(["naruto", "", 42, null, "goku"]));
		const mixed = renderHook(() => useFavorites());
		expect([...mixed.result.current.favoriteIds]).toEqual(["naruto", "goku"]);
	});

	it("keeps the cached ReadonlySet referentially stable across re-renders", async () => {
		const { FAVORITES_STORAGE_KEY, useFavorites } = await loadFavoritesHook();
		localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(["naruto"]));

		const { result, rerender } = renderHook(() => useFavorites());
		const firstSnapshot = result.current.favoriteIds;
		rerender();
		expect(result.current.favoriteIds).toBe(firstSnapshot);
	});

	it("reacts to cross-tab storage events for the favorites key only", async () => {
		const { FAVORITES_STORAGE_KEY, useFavorites } = await loadFavoritesHook();
		const { result } = renderHook(() => useFavorites());

		expect(result.current.favoriteIds.size).toBe(0);

		act(() => {
			localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(["eren"]));
			window.dispatchEvent(new StorageEvent("storage", { key: FAVORITES_STORAGE_KEY }));
		});
		expect([...result.current.favoriteIds]).toEqual(["eren"]);
	});
});
