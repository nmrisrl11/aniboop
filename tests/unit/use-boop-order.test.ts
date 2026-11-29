import { BOOP_ORDER_STORAGE_KEY, useBoopOrder } from "@/hooks/use-boop-order";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("useBoopOrder", () => {
	it("defaults to cycle and persists valid boop order updates", () => {
		const { result } = renderHook(() => useBoopOrder());
		expect(result.current.boopOrder).toBe("cycle");

		act(() => {
			result.current.setBoopOrder("random");
		});
		expect(result.current.boopOrder).toBe("random");
		expect(localStorage.getItem(BOOP_ORDER_STORAGE_KEY)).toBe("random");

		act(() => {
			result.current.setBoopOrder("escalate");
		});
		expect(result.current.boopOrder).toBe("escalate");
		expect(localStorage.getItem(BOOP_ORDER_STORAGE_KEY)).toBe("escalate");
	});

	it("falls back to cycle when localStorage holds an invalid value", () => {
		localStorage.setItem(BOOP_ORDER_STORAGE_KEY, "invalid-mode");
		const { result } = renderHook(() => useBoopOrder());
		expect(result.current.boopOrder).toBe("cycle");
	});

	it("syncs across tabs via storage events", () => {
		const { result } = renderHook(() => useBoopOrder());
		expect(result.current.boopOrder).toBe("cycle");

		act(() => {
			localStorage.setItem(BOOP_ORDER_STORAGE_KEY, "escalate");
			window.dispatchEvent(new StorageEvent("storage", { key: BOOP_ORDER_STORAGE_KEY }));
		});

		expect(result.current.boopOrder).toBe("escalate");
	});
});
