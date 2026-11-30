import type { BoopOrder } from "@/components/mascot/mascot";
import type { Reaction } from "@/lib/mascot-sprites";

export const DEFAULT_SNIPPET_PAYOFFS: readonly Reaction[] = ["heart", "sparkle", "delighted"];
export const DEFAULT_SNIPPET_PINCH: Reaction = "surprised";
export const DEFAULT_SNIPPET_RELEASE: Reaction = "delighted";
export const DEFAULT_SNIPPET_SIZE = 140;
export const SNIPPET_SIZE_PRESETS = [96, 140, 216] as const;

export type MascotSnippetOptions = {
	directionsName?: string | null;
	reactionsName?: string | null;
	label?: string | null;
	size: number;
	mode: BoopOrder;
	payoffs: readonly Reaction[];
	pinchReaction: Reaction;
	releaseReaction: Reaction;
	includeSoundCallback: boolean;
};

export function sanitizeSheetPath(filename: string | null | undefined, fallback: string): string {
	const raw = filename?.trim() ?? "";
	if (!raw || raw.startsWith("blob:") || /^https?:\/\//i.test(raw)) {
		return `/mascots/${fallback}`;
	}
	const base = raw.split(/[\\/]/).pop() ?? "";
	const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-");
	return `/mascots/${cleaned || fallback}`;
}

function areReactionListsEqual(a: readonly Reaction[], b: readonly Reaction[]): boolean {
	return a.length === b.length && a.every((value, index) => value === b[index]);
}

export function buildMascotSnippet({
	directionsName,
	reactionsName,
	label,
	size,
	mode,
	payoffs,
	pinchReaction,
	releaseReaction,
	includeSoundCallback,
}: MascotSnippetOptions): string {
	const directionsPath = sanitizeSheetPath(directionsName, "mascot-directions.webp");
	const reactionsPath = sanitizeSheetPath(reactionsName, "mascot-reactions.webp");

	const props: string[] = [
		`      directions=${JSON.stringify(directionsPath)}`,
		`      reactions=${JSON.stringify(reactionsPath)}`,
	];

	const trimmedLabel = label?.trim();
	if (trimmedLabel && trimmedLabel !== "Uploaded mascot preview") {
		props.push(`      label=${JSON.stringify(trimmedLabel)}`);
	}

	props.push(`      mode=${JSON.stringify(mode)}`);

	if (
		mode === "escalate" &&
		payoffs.length > 0 &&
		!areReactionListsEqual(payoffs, DEFAULT_SNIPPET_PAYOFFS)
	) {
		const list = payoffs.map((item) => JSON.stringify(item)).join(", ");
		props.push(`      payoffs={[${list}]}`);
	}

	if (pinchReaction !== DEFAULT_SNIPPET_PINCH) {
		props.push(`      pinchReaction=${JSON.stringify(pinchReaction)}`);
	}

	if (releaseReaction !== DEFAULT_SNIPPET_RELEASE) {
		props.push(`      releaseReaction=${JSON.stringify(releaseReaction)}`);
	}

	props.push(`      size={${size}}`);

	if (includeSoundCallback) {
		props.push(
			`      onReact={(reaction) => {\n        // Play a sound cue or trigger analytics for \`reaction\`\n        console.log("booped:", reaction);\n      }}`,
		);
	}

	return `import { Mascot } from "./mascot";

export function MascotDemo() {
  return (
    <Mascot
${props.join("\n")}
    />
  );
}`;
}
