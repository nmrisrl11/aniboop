import { expect, test, TINY_PNG_BUFFER } from "./fixtures";

test.describe("mascot playground", () => {
	test("preloads a character via ?character=<id> and switches characters from Catalog", async ({
		page,
	}) => {
		await page.goto("/playground?character=naruto");

		const mascot = page.getByRole("button", { name: "Boop Naruto Uzumaki" });
		await expect(mascot).toBeVisible();

		// Open Catalog from Playground and load another character
		await page.getByRole("button", { name: /Catalog/i }).click();
		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();

		await dialog.getByRole("textbox", { name: "Search catalog" }).fill("Monkey D. Luffy");
		await dialog
			.getByRole("button", { name: /Monkey D\. Luffy/i })
			.first()
			.click();

		await expect(page).toHaveURL(/\/playground\?character=luffy$/);
		await expect(page.getByRole("button", { name: "Boop Monkey D. Luffy" })).toBeVisible();
	});

	test("accepts uploaded custom 3x3 Directions and Reactions sheets locally", async ({ page }) => {
		await page.goto("/playground");

		await expect(page.getByText("Drop your sheets to preview")).toBeVisible();

		const fileInputs = page.locator('input[type="file"]');
		await expect(fileInputs).toHaveCount(2);

		// Upload Directions sheet (slot 0) and Reactions sheet (slot 1)
		await fileInputs.nth(0).setInputFiles({
			name: "custom-directions.png",
			mimeType: "image/png",
			buffer: TINY_PNG_BUFFER,
		});
		await fileInputs.nth(1).setInputFiles({
			name: "custom-reactions.png",
			mimeType: "image/png",
			buffer: TINY_PNG_BUFFER,
		});

		const previewMascot = page.getByRole("button", { name: "Boop Uploaded mascot preview" });
		await expect(previewMascot).toBeVisible();

		// Booping the uploaded mascot works interactively
		await previewMascot.click();
		await expect(previewMascot).toBeVisible();
	});
});
