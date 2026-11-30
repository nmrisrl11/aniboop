import {
	buildMascotSnippet,
	DEFAULT_SNIPPET_PAYOFFS,
	DEFAULT_SNIPPET_PINCH,
	DEFAULT_SNIPPET_RELEASE,
	sanitizeSheetPath,
} from "@/lib/mascot-snippet";
import { describe, expect, it } from "vitest";

describe("sanitizeSheetPath", () => {
	it("never leaks blob or remote URLs", () => {
		expect(sanitizeSheetPath("blob:http://localhost:3000/abc", "mascot-directions.webp")).toBe(
			"/mascots/mascot-directions.webp",
		);
		expect(sanitizeSheetPath("https://cdn.example.com/a.webp", "mascot-directions.webp")).toBe(
			"/mascots/mascot-directions.webp",
		);
	});

	it("sanitizes filenames cleanly into /mascots/ paths", () => {
		expect(sanitizeSheetPath("gojo directions (v2).png", "mascot-directions.webp")).toBe(
			"/mascots/gojo-directions-v2-.png",
		);
	});
});

describe("buildMascotSnippet", () => {
	it("emits a minimal snippet for default props", () => {
		const code = buildMascotSnippet({
			directionsName: "gojo-directions.webp",
			reactionsName: "gojo-reactions.webp",
			label: "Satoru Gojo",
			size: 140,
			mode: "cycle",
			payoffs: DEFAULT_SNIPPET_PAYOFFS,
			pinchReaction: DEFAULT_SNIPPET_PINCH,
			releaseReaction: DEFAULT_SNIPPET_RELEASE,
			includeSoundCallback: false,
		});

		expect(code).toContain('directions="/mascots/gojo-directions.webp"');
		expect(code).toContain('reactions="/mascots/gojo-reactions.webp"');
		expect(code).toContain('label="Satoru Gojo"');
		expect(code).toContain('mode="cycle"');
		expect(code).toContain("size={140}");
		expect(code).not.toContain("payoffs=");
		expect(code).not.toContain("pinchReaction=");
		expect(code).not.toContain("onReact=");
	});

	it("includes custom payoffs, pinch/release reactions, and onReact when configured", () => {
		const code = buildMascotSnippet({
			directionsName: null,
			reactionsName: null,
			label: "Uploaded mascot preview",
			size: 216,
			mode: "escalate",
			payoffs: ["wink", "bashful"],
			pinchReaction: "dizzy",
			releaseReaction: "heart",
			includeSoundCallback: true,
		});

		expect(code).not.toContain("label=");
		expect(code).toContain('mode="escalate"');
		expect(code).toContain('payoffs={["wink", "bashful"]}');
		expect(code).toContain('pinchReaction="dizzy"');
		expect(code).toContain('releaseReaction="heart"');
		expect(code).toContain("size={216}");
		expect(code).toContain("onReact={(reaction) =>");
	});
});
