import {
	BOOP_WAVE_COOLDOWN_MS,
	computeWaveDelayMs,
	resetBoopWaveState,
	subscribeToBoopWave,
	triggerBoopWave,
} from "@/components/mascot/boop-wave";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("boop-wave", () => {
	beforeEach(() => {
		resetBoopWaveState();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("computes distance-based stagger delays capped at 650ms", () => {
		expect(computeWaveDelayMs(0, 0, 0, 0)).toBe(0);
		expect(computeWaveDelayMs(0, 0, 100, 0)).toBe(55);
		expect(computeWaveDelayMs(100, 100, 400, 500)).toBe(275);
		expect(computeWaveDelayMs(0, 0, 2000, 2000)).toBe(650);
	});

	it("returns null when there are no subscribers", () => {
		expect(triggerBoopWave({ x: 100, y: 200 })).toBeNull();
	});

	it("notifies active subscribers, enforces cooldown, and cleans up on unsubscribe", () => {
		let now = 10_000;
		vi.spyOn(performance, "now").mockImplementation(() => now);

		const listenerA = vi.fn();
		const listenerB = vi.fn();
		const unsubA = subscribeToBoopWave(listenerA);
		const unsubB = subscribeToBoopWave(listenerB);

		const first = triggerBoopWave({ x: 320, y: 640 });
		expect(first).toEqual({ id: 1, originX: 320, originY: 640 });
		expect(listenerA).toHaveBeenCalledTimes(1);
		expect(listenerB).toHaveBeenCalledTimes(1);

		// Blocked while inside cooldown window
		now += BOOP_WAVE_COOLDOWN_MS - 1;
		expect(triggerBoopWave({ x: 10, y: 20 })).toBeNull();
		expect(listenerA).toHaveBeenCalledTimes(1);

		// Allowed once cooldown elapses; unsubscribed listener is no longer called
		unsubA();
		now += 1;
		const second = triggerBoopWave({ x: 50, y: 60 });
		expect(second).toEqual({ id: 2, originX: 50, originY: 60 });
		expect(listenerA).toHaveBeenCalledTimes(1);
		expect(listenerB).toHaveBeenCalledTimes(2);

		unsubB();
	});
});
