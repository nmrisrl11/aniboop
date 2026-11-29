import { test as base, expect, type Locator, type Page } from "@playwright/test";

// Valid 1x1 transparent PNG (67 bytes) — decodes reliably in Chromium img.decode() and createImageBitmap().
export const TINY_PNG_BUFFER = Buffer.from(
	"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
	"base64",
);

const MASCOT_ASSET_PATTERN = /\/(previews|gallery-sheets|sheets)\/[^/?#]+\.webp(\?.*)?$/;

/**
 * Waits until at least one matching button inside `<main>` sits cleanly between the sticky header
 * and floating bottom dock, then returns a locator for the unobstructed button closest to center.
 */
export async function getVisibleCenterButton(page: Page, name: RegExp | string): Promise<Locator> {
	const candidates = page.getByRole("main").getByRole("button", { name });
	const viewport = page.viewportSize() ?? { width: 1280, height: 720 };
	const centerX = viewport.width / 2;
	const centerY = viewport.height / 2;

	let bestIndex = -1;

	await expect
		.poll(
			async () => {
				const count = await candidates.count();
				let foundIndex = -1;
				let bestDistance = Number.POSITIVE_INFINITY;

				for (let i = 0; i < count; i++) {
					const box = await candidates.nth(i).boundingBox();
					if (!box) continue;
					if (box.y < 80 || box.y + box.height > viewport.height - 96) continue;

					const dist = Math.hypot(
						box.x + box.width / 2 - centerX,
						box.y + box.height / 2 - centerY,
					);
					if (dist < bestDistance) {
						bestDistance = dist;
						foundIndex = i;
					}
				}

				bestIndex = foundIndex;
				return foundIndex !== -1;
			},
			{ timeout: 10_000 },
		)
		.toBe(true);

	const chosen = candidates.nth(bestIndex);
	const exactLabel = await chosen.getAttribute("aria-label");
	if (exactLabel) {
		const byLabel = page.getByRole("main").getByRole("button", { name: exactLabel, exact: true });
		const labelCount = await byLabel.count();
		if (labelCount === 1) {
			return byLabel;
		}
	}

	return chosen;
}

export const test = base.extend({
	page: async ({ page }, providePage) => {
		// Skip the first-visit splash animation so gallery tests start immediately.
		await page.addInitScript(() => {
			window.sessionStorage.setItem("aniboop-splash-seen", "1");
		});

		// Silence Vercel Analytics script 404s when running locally against `next start`.
		await page.route("**/_vercel/insights/**", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/javascript",
				body: "",
			});
		});

		// Serve mascot sprite sheets from memory so E2E runs without R2 secrets or local gitignored WebPs.
		await page.route(MASCOT_ASSET_PATTERN, async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "image/png",
				headers: {
					"access-control-allow-origin": "*",
					"cache-control": "public, max-age=3600",
				},
				body: TINY_PNG_BUFFER,
			});
		});

		await providePage(page);
	},
});

export { expect };
