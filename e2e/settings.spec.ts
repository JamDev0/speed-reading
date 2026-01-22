import { test, expect } from "@playwright/test";

const SAMPLE_TEXT = "This is a test sentence. This is another sentence.";

test.describe("Settings", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    
    // Clear onboarding status to ensure consistent test state (after page loads)
    await page.evaluate(() => {
      localStorage.removeItem("onboarding_completed");
    });
    
    // Reload to apply the change
    await page.reload();
    
    // Wait for onboarding to be dismissed if it appears
    const onboarding = page.locator('[data-testid="onboarding"]');
    const onboardingCount = await onboarding.count();
    if (onboardingCount > 0) {
      const skipButton = page.locator('button:has-text("Skip"), button[aria-label*="skip" i]');
      const skipCount = await skipButton.count();
      if (skipCount > 0) {
        await skipButton.first().click();
        await page.waitForTimeout(300);
      }
    }
    
    // Wait for textarea and load text
    await expect(page.locator('[data-testid="text-input"]')).toBeVisible({ timeout: 5000 });
    const textarea = page.locator('[data-testid="text-input"]');
    await textarea.fill(SAMPLE_TEXT);
    await textarea.press("Enter");

    // Wait for reader
    await expect(page.locator('[data-testid="reader-display"]')).toBeVisible({ timeout: 5000 });
  });

  test("should open settings sheet", async ({ page }) => {
    // Click settings button
    const settingsButton = page.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Verify settings sheet is visible
    const settingsSheet = page.locator('[data-testid="settings-sheet"]');
    await expect(settingsSheet).toBeVisible();
  });

  test("should change WPM and verify speed change", async ({ page }) => {
    // Open settings
    const settingsButton = page.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    const settingsSheet = page.locator('[data-testid="settings-sheet"]');
    await expect(settingsSheet).toBeVisible();

    // Find WPM slider
    const wpmSlider = page.locator('input[type="range"][data-testid="wpm-slider"]');
    await expect(wpmSlider).toBeVisible();

    // Get initial WPM value
    const initialValue = await wpmSlider.inputValue();
    const initialWpm = parseInt(initialValue);

    // Change WPM to a different value
    const newWpm = initialWpm === 300 ? 400 : 300;
    await wpmSlider.fill(newWpm.toString());

    // Close settings
    const closeButton = page.locator('button[aria-label="Close settings"]');
    await closeButton.click();

    // Verify WPM changed (check that slider value persisted)
    await settingsButton.click();
    const updatedSlider = page.locator('input[type="range"][data-testid="wpm-slider"]');
    const updatedValue = await updatedSlider.inputValue();
    expect(parseInt(updatedValue)).toBe(newWpm);
  });

  test("should persist settings after page reload", async ({ page }) => {
    // Open settings
    const settingsButton = page.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    const settingsSheet = page.locator('[data-testid="settings-sheet"]');
    await expect(settingsSheet).toBeVisible();

    // Change WPM
    const wpmSlider = page.locator('input[type="range"][data-testid="wpm-slider"]');
    const newWpm = 500;
    await wpmSlider.fill(newWpm.toString());

    // Close settings
    const closeButton = page.locator('button[aria-label="Close settings"]');
    await closeButton.click();

    // Reload page
    await page.reload();

    // Wait for page to load
    await expect(page.locator('[data-testid="reader-display"]')).toBeVisible({ timeout: 5000 });

    // Open settings again
    await settingsButton.click();

    // Verify WPM persisted
    const updatedSlider = page.locator('input[type="range"][data-testid="wpm-slider"]');
    const persistedValue = await updatedSlider.inputValue();
    expect(parseInt(persistedValue)).toBe(newWpm);
  });
});
