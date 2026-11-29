import { expect, getVisibleCenterButton, test } from "./fixtures";

test.describe("character catalog", () => {
	test("opens with Ctrl+K, searches by name/series, filters by Favorites, and links empty state to character request", async ({
		page,
	}) => {
		await page.goto("/");

		// Heart one character first so Favorites filter is active in Catalog
		const firstFav = await getVisibleCenterButton(page, /^Add to favorites: /);
		await firstFav.click();

		// Open Catalog with Ctrl+K
		await page.keyboard.press("Control+k");
		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();

		const searchInput = dialog.getByRole("textbox", { name: "Search catalog" });
		await expect(searchInput).toBeVisible();

		// Search by character name
		await searchInput.fill("Luffy");
		await expect(dialog.getByText("Monkey D. Luffy")).toBeVisible();

		// Search by series name
		await searchInput.fill("Solo Leveling");
		await expect(dialog.getByText("Sung Jinwoo")).toBeVisible();

		// Empty state shows pre-filled Request a character GitHub issue link
		await searchInput.fill("ZzzUnmatchedHero");
		await expect(dialog.getByText(/No match for/i)).toBeVisible();
		const requestLink = dialog.getByRole("link", { name: "Request a character" });
		await expect(requestLink).toHaveAttribute(
			"href",
			/github\.com\/nmrisrl11\/aniboop\/issues\/new\?template=character-request\.yml.*character=ZzzUnmatchedHero/,
		);

		// Reset search and select a character via keyboard/click to open Character Details
		await dialog.getByRole("button", { name: "Reset search" }).click();
		await expect(searchInput).toHaveValue("");

		await searchInput.fill("Naruto Uzumaki");
		await dialog
			.getByRole("button", { name: /Naruto Uzumaki/i })
			.first()
			.click();

		await expect(page).toHaveURL(/\/\?character=naruto$/);
		await expect(page.getByRole("heading", { name: "Naruto Uzumaki" })).toBeVisible();
	});

	test("jumps to a character in the grid from Catalog without opening details", async ({
		page,
	}) => {
		await page.goto("/");

		// Wait for gallery hydration before invoking the Catalog shortcut
		await getVisibleCenterButton(page, /^Add to favorites: /);

		await page.keyboard.press("Control+k");
		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();

		const searchInput = dialog.getByRole("textbox", { name: "Search catalog" });
		await searchInput.fill("Tetsuya Kuroko");

		const jumpButton = dialog.getByRole("button", { name: "Jump to in grid: Tetsuya Kuroko" });
		await expect(jumpButton).toBeVisible();
		await jumpButton.click();

		await expect(dialog).toBeHidden();
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole("button", { name: "Tetsuya Kuroko" }).first()).toBeVisible();
	});
});
