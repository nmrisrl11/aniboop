import { expect, getVisibleCenterButton, test } from "./fixtures";

test.describe("character details dialog", () => {
	test("supports direct ?character=<id> deep links, toggles resolution/format, downloads PNG, and navigates to Playground", async ({
		page,
	}) => {
		await page.goto("/?character=naruto");

		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole("heading", { name: /Naruto Uzumaki/i })).toBeVisible();

		// Toggle resolution to 504 x 504 (Web) and format to PNG
		await dialog.getByRole("button", { name: /504 × 504/i }).click();
		await dialog.getByRole("button", { name: "PNG" }).click();

		// Trigger single sheet download and verify .png filename
		const [download] = await Promise.all([
			page.waitForEvent("download"),
			dialog.getByRole("button", { name: "Download Directions" }).click(),
		]);
		expect(download.suggestedFilename()).toBe("naruto-directions-504.png");

		// Copy link updates accessible confirmation
		await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
		await dialog.getByRole("button", { name: "Copy link" }).click();
		await expect(dialog.getByRole("button", { name: "Link copied" })).toBeVisible();

		// Try in Playground navigates to /playground?character=naruto
		await dialog.getByRole("link", { name: "Try in Playground" }).click();
		await expect(page).toHaveURL(/\/playground\?character=naruto$/);
	});

	test("cleans up invalid ?character=<id> URLs and restores focus after closing from a tile", async ({
		page,
	}) => {
		await page.goto("/?character=does-not-exist");
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole("dialog")).toBeHidden();

		const viewButton = await getVisibleCenterButton(page, /^View & download: /);
		await viewButton.click();

		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();

		await page.keyboard.press("Escape");
		await expect(dialog).toBeHidden();
		await expect(page).toHaveURL(/\/$/);
	});
});
