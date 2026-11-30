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

		// Validation badge opens a Popover with the 1×1 test fixture findings
		const issuesButton = page.getByRole("button", { name: /Directions sheet validation/i });
		await expect(issuesButton).toBeVisible();
		await issuesButton.click();
		await expect(page.getByText(/Low resolution/i)).toBeVisible();
		await page.keyboard.press("Escape");

		// Frame Inspector locks and unlocks frames cleanly
		await page.getByRole("tab", { name: "Inspect frames" }).click();
		const heartButton = page.getByRole("button", { name: "Inspect reaction: heart" });
		await heartButton.click();
		await expect(heartButton).toHaveAttribute("aria-pressed", "true");
		await expect(page.getByText(/Frame locked/i)).toBeVisible();

		// Booping the mascot resumes live mode
		await previewMascot.click();
		await expect(heartButton).toHaveAttribute("aria-pressed", "false");

		// Embed code generator updates live and never emits blob: URLs
		await page.getByRole("tab", { name: "Embed code" }).click();
		const codeRegion = page.getByLabel("Generated Mascot React snippet");
		await expect(codeRegion).toContainText('directions="/mascots/custom-directions.png"');
		await expect(codeRegion).not.toContainText("blob:");

		await page.getByRole("button", { name: "216" }).click();
		await page.getByRole("switch", { name: /onReact/i }).click();
		await expect(codeRegion).toContainText("size={216}");
		await expect(codeRegion).toContainText("onReact={(reaction) =>");
	});
});
