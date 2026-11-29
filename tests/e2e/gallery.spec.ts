import { expect, getVisibleCenterButton, test } from "./fixtures";

test.describe("gallery interactions", () => {
	test("boops a mascot on click and keeps dragging distinct from booping", async ({ page }) => {
		await page.goto("/");

		// Lock onto the center mascot by its exact aria-label so virtualized DOM shifts never retarget it
		const initialTarget = await getVisibleCenterButton(page, /^Boop /);
		const mascotLabel = await initialTarget.getAttribute("aria-label");
		expect(mascotLabel).toBeTruthy();

		const mascot = page
			.getByRole("main")
			.getByRole("button", { name: mascotLabel ?? "" })
			.first();
		const spriteLayer = mascot.locator("span > span");
		await expect(spriteLayer).toHaveCSS("background-image", /previews|directions/);

		// Dragging across the mascot pans the grid without triggering a reaction sheet
		const beforeBox = await mascot.boundingBox();
		expect(beforeBox).not.toBeNull();
		if (!beforeBox) return;

		const startX = beforeBox.x + beforeBox.width / 2;
		const startY = beforeBox.y + beforeBox.height / 2;
		await page.mouse.move(startX, startY);
		await page.mouse.down();
		await page.mouse.move(startX + 80, startY + 50, { steps: 10 });
		await page.mouse.up();

		await expect(spriteLayer).not.toHaveCSS("background-image", /reactions\.webp/);

		// Confirm the tile actually moved during the drag and wait for inertia to settle
		let previousX = beforeBox.x;
		let previousY = beforeBox.y;
		await expect
			.poll(
				async () => {
					const box = await mascot.boundingBox();
					if (!box) return false;
					const settled =
						Math.abs(box.x - previousX) < 0.5 &&
						Math.abs(box.y - previousY) < 0.5 &&
						Math.hypot(box.x - beforeBox.x, box.y - beforeBox.y) > 10;
					previousX = box.x;
					previousY = box.y;
					return settled;
				},
				{ intervals: [120, 150, 150, 200], timeout: 5000 },
			)
			.toBe(true);

		// Now boop a centered mascot (locked by exact aria-label) and verify reactions.webp loads
		const centeredCandidate = await getVisibleCenterButton(page, /^Boop /);
		const targetLabel = await centeredCandidate.getAttribute("aria-label");
		expect(targetLabel).toBeTruthy();

		const boopTarget = page
			.getByRole("main")
			.getByRole("button", { name: targetLabel ?? "" })
			.first();
		const targetSprite = boopTarget.locator("span > span");
		await boopTarget.click();
		await expect(targetSprite).toHaveCSS("background-image", /reactions\.webp/);
	});

	test("keeps View & download and Favorite distinct from boop activation", async ({ page }) => {
		await page.goto("/");

		const favButton = await getVisibleCenterButton(page, /^Add to favorites: /);
		const favLabel = await favButton.getAttribute("aria-label");
		const characterName = favLabel?.replace(/^Add to favorites:\s*/, "") ?? "";
		expect(characterName.length).toBeGreaterThan(0);

		await favButton.click();

		// Dialog should NOT open when toggling favorite
		await expect(page.getByRole("dialog")).toBeHidden();
		await expect(
			page
				.getByRole("main")
				.getByRole("button", { name: `Remove from favorites: ${characterName}` })
				.first(),
		).toBeVisible();

		// Clicking View & download opens Character Details dialog
		const viewButton = await getVisibleCenterButton(page, `View & download: ${characterName}`);
		await viewButton.click();

		await expect(page.getByRole("dialog")).toBeVisible();
		await expect(page).toHaveURL(/\?character=/);
	});

	test("respects prefers-reduced-motion by disabling gaze tracking while allowing boops", async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/");

		const mascot = await getVisibleCenterButton(page, /^Boop /);
		const spriteLayer = mascot.locator("span > span");

		// Moving pointer across the viewport should keep the still preview (no direction-sheet gaze swap)
		await page.mouse.move(40, 40);
		await page.mouse.move(1100, 700, { steps: 5 });
		await expect(spriteLayer).toHaveCSS("background-image", /previews\//);

		// Booping still displays the reaction sheet
		await mascot.click();
		await expect(spriteLayer).toHaveCSS("background-image", /reactions\.webp/);
	});
});
