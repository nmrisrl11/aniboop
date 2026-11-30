import { expect, getVisibleCenterButton, test } from "./fixtures";

test.describe("floating gallery dock, URL state, and favorites", () => {
	test("filters by series via URL, supports Back/Forward, clears filter, and cleans invalid slugs", async ({
		page,
	}) => {
		// Invalid series slug is cleaned up automatically
		await page.goto("/?series=nonexistent-anime-slug");
		await expect(page).toHaveURL(/\/$/);

		// Open series picker in floating dock
		const seriesTrigger = page.getByRole("button", { name: "Filter by anime series" });
		await expect(seriesTrigger).toBeVisible();
		await seriesTrigger.click();

		const narutoOption = page.getByRole("option", { name: /^Naruto\b/ });
		await expect(narutoOption).toBeVisible();
		await narutoOption.click();

		await expect(page).toHaveURL(/\/\?series=naruto$/);
		await expect(seriesTrigger).toContainText("Naruto");

		// Browser Back restores unfiltered URL; Forward re-applies series filter
		await page.goBack();
		await expect(page).toHaveURL(/\/$/);
		await page.goForward();
		await expect(page).toHaveURL(/\/\?series=naruto$/);

		// One-click clear button resets the series filter
		await page.getByRole("button", { name: "Clear series filter" }).click();
		await expect(page).toHaveURL(/\/$/);
		await expect(seriesTrigger).toContainText("All series");
	});

	test("exits Favorites mode when last favorite is unhearted and does not re-filter on next heart", async ({
		page,
	}) => {
		await page.goto("/");

		const favDockButton = page.getByRole("button", { name: /^Favorites(\s+\d+)?$/ });
		await expect(favDockButton).toBeDisabled();

		// Heart one character on the grid
		const firstAddFav = await getVisibleCenterButton(page, /^Add to favorites: /);
		await firstAddFav.click();

		await expect(favDockButton).toBeEnabled();
		await expect(favDockButton).toContainText("1");

		// Filter grid to Favorites
		await favDockButton.click();
		await expect(favDockButton).toHaveAttribute("aria-pressed", "true");

		// Unheart the last favorited character
		const removeFav = await getVisibleCenterButton(page, /^Remove from favorites: /);
		await removeFav.click();

		// Grid exits Favorites mode and disables the Favorites button
		await expect(favDockButton).toHaveAttribute("aria-pressed", "false");
		await expect(favDockButton).toBeDisabled();

		// Hearting another character updates count without re-entering Favorites mode
		const nextAddFav = await getVisibleCenterButton(page, /^Add to favorites: /);
		await nextAddFav.click();
		await expect(favDockButton).toContainText("1");
		await expect(favDockButton).toHaveAttribute("aria-pressed", "false");
	});

	test("opens a random character via Surprise me and rerolls with history replace", async ({
		page,
	}) => {
		await page.goto("/");

		await page.getByRole("button", { name: "Surprise me" }).click();
		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();
		await expect(page).toHaveURL(/\?character=/);

		const firstUrl = page.url();
		const modalSurprise = dialog.getByRole("button", { name: "Surprise me" });
		await modalSurprise.click();

		await expect(dialog).toBeVisible();
		await expect(page).not.toHaveURL(firstUrl);

		// Because in-modal reroll uses history: "replace", one Back closes the dialog back to "/"
		await page.goBack();
		await expect(page).toHaveURL(/\/$/);
		await expect(dialog).toBeHidden();
	});

	test("tracks boops in Boopdex, persists across reload, filters series, and resets", async ({
		page,
	}) => {
		await page.goto("/");

		// Boop a visible mascot
		const mascot = await getVisibleCenterButton(page, /^Boop /);
		await mascot.click();

		const boopdexTrigger = page.getByRole("button", { name: /^Boopdex: 1 of \d+ booped$/ });
		await expect(boopdexTrigger).toBeVisible();

		// Persists across reload
		await page.reload();
		await expect(boopdexTrigger).toBeVisible();

		// Open Boopdex popover and click a series to filter the live grid
		await boopdexTrigger.click();
		await expect(page.getByText("First Boop")).toBeVisible();
		await page.getByRole("button", { name: /^One Piece/ }).click();
		await expect(page).toHaveURL(/\/\?series=one-piece$/);

		// Reopen Boopdex and 2-click reset progress
		await boopdexTrigger.click();
		await page.getByRole("button", { name: "Reset progress" }).click();
		await page.getByRole("button", { name: "Click again to confirm" }).click();
		await expect(page.getByRole("button", { name: /^Boopdex: 0 of \d+ booped$/ })).toBeVisible();
	});

	test("triggers a Boop wave across visible mascots without incrementing Boopdex", async ({
		page,
	}) => {
		await page.goto("/");

		// Ensure center mascot is mounted and showing preview/directions before wave
		const mascot = await getVisibleCenterButton(page, /^Boop /);
		const spriteLayer = mascot.locator("span > span");
		await expect(spriteLayer).toHaveCSS("background-image", /previews|directions/);

		// Trigger Boop wave from the dock button
		await page.getByRole("button", { name: "Boop wave" }).click();

		// Visible mascot reacts with its reactions sheet
		await expect(spriteLayer).toHaveCSS("background-image", /reactions\.webp/);

		// Wave reactions should not unlock Boopdex progress
		await expect(page.getByRole("button", { name: /^Boopdex: 0 of \d+ booped$/ })).toBeVisible();
	});
});
