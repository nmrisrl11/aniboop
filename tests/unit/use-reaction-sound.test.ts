import { SOUND_STORAGE_KEY, useReactionSound } from "@/hooks/use-reaction-sound";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

type MockSourceNode = {
	buffer: AudioBuffer | null;
	onended: (() => void) | null;
	connect: ReturnType<typeof vi.fn>;
	disconnect: ReturnType<typeof vi.fn>;
	start: ReturnType<typeof vi.fn>;
	stop: ReturnType<typeof vi.fn>;
};

function installMockAudioContext() {
	const createdSources: MockSourceNode[] = [];
	const resume = vi.fn(() => Promise.resolve());
	const close = vi.fn(() => Promise.resolve());

	class MockAudioContext {
		state: AudioContextState = "running";
		sampleRate = 44100;
		destination = {} as AudioDestinationNode;
		resume = resume;
		close = close;

		createBuffer(_channels: number, length: number) {
			const data = new Float32Array(length);
			return {
				getChannelData: () => data,
			} as unknown as AudioBuffer;
		}

		createBufferSource() {
			const source: MockSourceNode = {
				buffer: null,
				onended: null,
				connect: vi.fn(),
				disconnect: vi.fn(),
				start: vi.fn(),
				stop: vi.fn(),
			};
			createdSources.push(source);
			return source as unknown as AudioBufferSourceNode;
		}
	}

	vi.stubGlobal("AudioContext", MockAudioContext);
	return { createdSources, resume, close };
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("useReactionSound", () => {
	it("defaults to muted, persists toggles, and responds to cross-tab storage events", () => {
		installMockAudioContext();
		const { result } = renderHook(() => useReactionSound());

		expect(result.current.soundEnabled).toBe(false);

		act(() => {
			result.current.toggleSound();
		});
		expect(result.current.soundEnabled).toBe(true);
		expect(localStorage.getItem(SOUND_STORAGE_KEY)).toBe("true");

		act(() => {
			localStorage.setItem(SOUND_STORAGE_KEY, "false");
			window.dispatchEvent(new StorageEvent("storage", { key: SOUND_STORAGE_KEY }));
		});
		expect(result.current.soundEnabled).toBe(false);
	});

	it("plays reaction sounds when enabled and enforces the 3-voice concurrency cap", () => {
		const { createdSources } = installMockAudioContext();
		const { result } = renderHook(() => useReactionSound());

		// No sound played while muted
		act(() => {
			result.current.playReactionSound("heart");
		});
		expect(createdSources).toHaveLength(0);

		// Enable sound and trigger 4 overlapping reactions
		act(() => {
			result.current.toggleSound();
		});
		act(() => {
			result.current.playReactionSound("heart");
			result.current.playReactionSound("sparkle");
			result.current.playReactionSound("wink");
			result.current.playReactionSound("delighted");
		});

		expect(createdSources).toHaveLength(4);
		expect(createdSources[0]?.stop).toHaveBeenCalledTimes(1);
		expect(createdSources[3]?.start).toHaveBeenCalledTimes(1);
	});
});
