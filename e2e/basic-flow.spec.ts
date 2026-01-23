import { test, expect } from "@playwright/test";

const SAMPLE_TEXT = "This is a test sentence. This is another sentence. And here is a third one.";

test.describe("Basic Reading Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    
    // Wait for page to be interactive
    await page.waitForLoadState("domcontentloaded");
    
    // Handle onboarding if it appears (wait up to 2 seconds for it)
    const onboarding = page.locator('[data-testid="onboarding"]');
    try {
      await onboarding.waitFor({ state: "visible", timeout: 2000 });
      // Onboarding is visible, skip it
      const skipButton = page.locator('button:has-text("Skip"), button[aria-label*="skip" i]');
      await skipButton.first().waitFor({ state: "visible", timeout: 1000 });
      await skipButton.first().click();
      // Wait for onboarding to be fully dismissed
      await onboarding.waitFor({ state: "hidden", timeout: 2000 });
    } catch (e) {
      // Onboarding didn't appear or already dismissed, continue
    }
    
    // Wait for textarea to be visible (with longer timeout to account for tokenization)
    await expect(page.locator('[data-testid="text-input"], textarea')).toBeVisible({ timeout: 10000 });
  });

  test("should paste text and begin RSVP playback", async ({ page }) => {
    // Paste text into input
    const textarea = page.locator('[data-testid="text-input"], textarea').first();
    await textarea.fill(SAMPLE_TEXT);
    await textarea.press("Enter");

    // Wait for text to be processed and reader to appear
    await expect(page.locator('[data-testid="reader-display"]')).toBeVisible({ timeout: 5000 });

    // Verify first word is displayed
    const readerDisplay = page.locator('[data-testid="reader-display"]');
    await expect(readerDisplay).toContainText("This");
  });

  test("should play on press-and-hold and pause on release", async ({ page }) => {
    // Load text
    const textarea = page.locator('[data-testid="text-input"], textarea').first();
    await textarea.fill(SAMPLE_TEXT);
    await textarea.press("Enter");

    // Wait for reader
    await expect(page.locator('[data-testid="reader-display"]')).toBeVisible({ timeout: 5000 });

    // Get initial word
    const readerDisplay = page.locator('[data-testid="reader-display"]');
    const initialWord = await readerDisplay.textContent();

    // Press and hold in thumb zone (press-to-play)
    const thumbZone = page.locator('[data-testid="thumb-zone"]');
    const thumbZoneBox = await thumbZone.boundingBox();
    if (!thumbZoneBox) {
      throw new Error("Thumb zone not found");
    }
    
    // Press down in the center of thumb zone
    await page.mouse.move(thumbZoneBox.x + thumbZoneBox.width / 2, thumbZoneBox.y + thumbZoneBox.height / 2);
    await page.mouse.down();
    
    // Wait for hold threshold (160ms) plus a bit more for playback to start
    await page.waitForTimeout(200);

    // Verify playback started (word should have changed)
    await page.waitForTimeout(500); // Wait for word to advance
    const wordAfterHold = await readerDisplay.textContent();
    expect(wordAfterHold).not.toBe(initialWord);

    // Release to pause
    await page.mouse.up();
    
    // Wait a bit
    await page.waitForTimeout(200);

    // Get word after release
    const wordAfterRelease = await readerDisplay.textContent();
    
    // Word should not have advanced much after release (playback paused)
    await page.waitForTimeout(500);
    const wordAfterPause = await readerDisplay.textContent();
    expect(wordAfterPause).toBe(wordAfterRelease); // Should be same (paused)
  });

  test("should show progress bar when text is loaded", async ({ page }) => {
    // Load text
    const textarea = page.locator('[data-testid="text-input"], textarea').first();
    await textarea.fill(SAMPLE_TEXT);
    await textarea.press("Enter");

    // Wait for reader
    await expect(page.locator('[data-testid="reader-display"]')).toBeVisible({ timeout: 5000 });

    // Verify progress bar exists
    const progressBar = page.locator('[data-testid="progress-bar"]');
    await expect(progressBar).toBeVisible();
  });
});
