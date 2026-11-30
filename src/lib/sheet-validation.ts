export type SheetValidationCode =
	| "non-square"
	| "not-divisible-by-3"
	| "low-res"
	| "high-res"
	| "opaque";

export type SheetValidationIssue = {
	code: SheetValidationCode;
	severity: "warning" | "info";
	message: string;
};

export type SheetValidationInput = {
	width: number;
	height: number;
	/** `null` or `undefined` skips transparency validation (e.g. catalog R2 sheets). */
	hasTransparency?: boolean | null;
};

const MIN_RECOMMENDED_PX = 360;
const MAX_RECOMMENDED_PX = 2048;
const ALPHA_SAMPLE_SIZE = 60;
const TRANSPARENT_ALPHA_THRESHOLD = 250;

export function validateSpriteSheet({
	width,
	height,
	hasTransparency,
}: SheetValidationInput): SheetValidationIssue[] {
	const issues: SheetValidationIssue[] = [];

	if (width !== height) {
		issues.push({
			code: "non-square",
			severity: "warning",
			message: "Image is not square — 3 × 3 sheets work best at a 1:1 ratio.",
		});
	}

	if (width % 3 !== 0 || height % 3 !== 0) {
		issues.push({
			code: "not-divisible-by-3",
			severity: "warning",
			message: "Dimensions aren’t divisible by 3 — cells may show slight seams.",
		});
	}

	if (Math.min(width, height) < MIN_RECOMMENDED_PX) {
		issues.push({
			code: "low-res",
			severity: "warning",
			message: "Low resolution (< 360 px) — preview may look soft.",
		});
	} else if (Math.max(width, height) > MAX_RECOMMENDED_PX) {
		issues.push({
			code: "high-res",
			severity: "info",
			message: "Large sheet (> 2048 px) — consider scaling to 1080 × 1080 for web.",
		});
	}

	if (hasTransparency === false) {
		issues.push({
			code: "opaque",
			severity: "warning",
			message: "No transparency detected — use a transparent PNG or WebP background.",
		});
	}

	return issues;
}

/**
 * Samples a local image onto a tiny 60 × 60 offscreen canvas (~14 KB RGBA buffer)
 * to check for any transparent pixels, then immediately releases the backing store.
 * Returns `null` if canvas readback is unavailable.
 */
export function detectImageTransparency(img: HTMLImageElement): boolean | null {
	if (typeof document === "undefined") return null;

	const canvas = document.createElement("canvas");
	canvas.width = ALPHA_SAMPLE_SIZE;
	canvas.height = ALPHA_SAMPLE_SIZE;

	try {
		const ctx = canvas.getContext("2d", { willReadFrequently: true });
		if (!ctx) return null;

		ctx.clearRect(0, 0, ALPHA_SAMPLE_SIZE, ALPHA_SAMPLE_SIZE);
		ctx.drawImage(img, 0, 0, ALPHA_SAMPLE_SIZE, ALPHA_SAMPLE_SIZE);
		const { data } = ctx.getImageData(0, 0, ALPHA_SAMPLE_SIZE, ALPHA_SAMPLE_SIZE);

		for (let i = 3; i < data.length; i += 4) {
			if (data[i] < TRANSPARENT_ALPHA_THRESHOLD) {
				return true;
			}
		}

		return false;
	} catch {
		return null;
	} finally {
		canvas.width = 0;
		canvas.height = 0;
	}
}
