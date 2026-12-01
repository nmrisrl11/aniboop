export const BOOP_WAVE_COOLDOWN_MS = 1000;
const WAVE_MS_PER_PX = 0.55;
const MAX_WAVE_DELAY_MS = 650;

export type BoopWaveEvent = {
	id: number;
	originX: number;
	originY: number;
};

type WaveListener = (event: BoopWaveEvent) => void;

const listeners = new Set<WaveListener>();
let nextWaveId = 1;
let lastWaveAt = -Infinity;
let paused = false;

export function setBoopWavePaused(nextPaused: boolean) {
	paused = nextPaused;
}

export function computeWaveDelayMs(
	originX: number,
	originY: number,
	targetX: number,
	targetY: number,
): number {
	const distance = Math.hypot(targetX - originX, targetY - originY);
	return Math.min(MAX_WAVE_DELAY_MS, Math.round(distance * WAVE_MS_PER_PX));
}

export function subscribeToBoopWave(listener: WaveListener) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function triggerBoopWave(origin?: { x: number; y: number }): BoopWaveEvent | null {
	if (paused || listeners.size === 0) return null;

	const now = performance.now();
	if (now - lastWaveAt < BOOP_WAVE_COOLDOWN_MS) return null;
	lastWaveAt = now;

	const fallbackX = typeof window !== "undefined" ? window.innerWidth / 2 : 0;
	const fallbackY = typeof window !== "undefined" ? Math.max(0, window.innerHeight - 36) : 0;
	const event: BoopWaveEvent = {
		id: nextWaveId++,
		originX: origin?.x ?? fallbackX,
		originY: origin?.y ?? fallbackY,
	};

	for (const listener of listeners) {
		listener(event);
	}
	return event;
}

export function resetBoopWaveState() {
	lastWaveAt = -Infinity;
	nextWaveId = 1;
	paused = false;
}
