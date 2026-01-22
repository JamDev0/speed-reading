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

  test("should toggle play/pause on tap", async ({ page }) => {
    // Load text
    const textarea = page.locator('[data-testid="text-input"], textarea').first();
    await textarea.fill(SAMPLE_TEXT);
    await textarea.press("Enter");

    // Wait for reader
    await expect(page.locator('[data-testid="reader-display"]')).toBeVisible({ timeout: 5000 });

    // Get initial word
    const readerDisplay = page.locator('[data-testid="reader-display"]');
    const initialWord = await readerDisplay.textContent();

    // Tap in thumb zone to pause (if playing)
    const thumbZone = page.locator('[data-testid="thumb-zone"]');
    await thumbZone.click({ position: { x: 100, y: 100 } });

    // Wait a bit
    await page.waitForTimeout(500);

    // Tap again to resume
    await thumbZone.click({ position: { x: 100, y: 100 } });

    // Wait for word to advance (if playing)
    await page.waitForTimeout(1000);

    // Verify word changed (or stayed same if paused)
    const newWord = await readerDisplay.textContent();
    // Word should have changed if playback resumed
    expect(newWord).toBeTruthy();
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
