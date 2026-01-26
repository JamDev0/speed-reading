import { test, expect } from "@playwright/test";

test.describe("Onboarding Flow", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to page FIRST before accessing localStorage
    await page.goto("/");
    
    // Clear onboarding status with correct key names (matching constants.ts STORAGE_KEYS)
    await page.evaluate(() => {
      localStorage.removeItem("speed-reading-onboarding-completed");
      localStorage.removeItem("speed-reading-calibration");
    });
    
    // Reload to apply cleared state
    await page.reload();
  });

  test("should show onboarding on first visit", async ({ page }) => {
    await page.goto("/");

    // Wait for page to load and sample text to be tokenized
    await page.waitForLoadState("domcontentloaded");
    
    // Wait for onboarding to appear (it loads sample text first)
    const onboarding = page.locator('[data-testid="onboarding"]');
    await expect(onboarding).toBeVisible({ timeout: 10000 });
    
    // Verify step 1 is shown
    await expect(page.locator('text="Press and Hold to Play"')).toBeVisible();
  });

  test("should allow skipping onboarding", async ({ page }) => {
    await page.goto("/");

    // Wait for onboarding to appear
    const onboarding = page.locator('[data-testid="onboarding"]');
    await expect(onboarding).toBeVisible({ timeout: 10000 });

    // Look for skip button
    const skipButton = page.locator('button:has-text("Skip")');
    await expect(skipButton).toBeVisible();
    
    await skipButton.click();
    
    // Onboarding should close
    await expect(onboarding).not.toBeVisible({ timeout: 2000 });
    
    // Verify onboarding is marked as completed
    const completed = await page.evaluate(() => {
      return localStorage.getItem("speed-reading-onboarding-completed") === "true";
    });
    expect(completed).toBe(true);
  });

  test("should complete onboarding flow through all steps", async ({ page }) => {
    await page.goto("/");

    // Wait for onboarding to appear and sample text to load
    const onboarding = page.locator('[data-testid="onboarding"]');
    await expect(onboarding).toBeVisible({ timeout: 10000 });
    
    // Wait for reader display to appear (sample text loaded)
    await expect(page.locator('[data-testid="reader-display"]')).toBeVisible({ timeout: 5000 });

    // Step 1: Press-and-hold to play for 2 seconds
    await expect(page.locator('text="Press and Hold to Play"')).toBeVisible();
    
    const thumbZone = page.locator('[data-testid="thumb-zone"]');
    const thumbZoneBox = await thumbZone.boundingBox();
    if (!thumbZoneBox) {
      throw new Error("Thumb zone not found");
    }
    
    // Press down in the center of thumb zone
    await page.mouse.move(thumbZoneBox.x + thumbZoneBox.width / 2, thumbZoneBox.y + thumbZoneBox.height / 2);
    await page.mouse.down();
    
    // Wait for hold threshold (160ms) plus 2 seconds for step completion
    await page.waitForTimeout(2200);
    
    // Verify step 2 is shown (scrubbing step)
    await expect(page.locator('text="Scrub Through Text"')).toBeVisible({ timeout: 2000 });
    
    // Step 2: Enter scrubbing mode (press-and-hold + drag)
    // Already holding, now drag horizontally
    await page.mouse.move(thumbZoneBox.x + thumbZoneBox.width / 2 + 50, thumbZoneBox.y + thumbZoneBox.height / 2);
    await page.waitForTimeout(200);
    
    // Verify scrubbing mode activated (context overlay should appear)
    const contextOverlay = page.locator('[data-testid="context-overlay"]');
    await expect(contextOverlay).toBeVisible({ timeout: 1000 });
    
    // Release to exit scrubbing
    await page.mouse.up();
    await page.waitForTimeout(300);
    
    // Verify step 3 is shown (settings step)
    await expect(page.locator('text="Adjust Your Speed"')).toBeVisible({ timeout: 2000 });
    
    // Step 3: Open settings and adjust WPM
    const settingsButton = page.locator('[data-testid="settings-button"]');
    await expect(settingsButton).toBeVisible();
    await settingsButton.click();
    
    // Wait for settings sheet to open
    const settingsSheet = page.locator('[data-testid="settings-sheet"]');
    await expect(settingsSheet).toBeVisible({ timeout: 1000 });
    
    // Find WPM slider and adjust it
    const wpmSlider = page.locator('input[type="range"]').first();
    await expect(wpmSlider).toBeVisible();
    
    // Get current value and adjust it
    const currentValue = await wpmSlider.inputValue();
    const newValue = String(parseInt(currentValue) + 50); // Increase by 50 WPM
    await wpmSlider.fill(newValue);
    
    // Wait for WPM adjustment to be detected and onboarding to complete
    await expect(onboarding).not.toBeVisible({ timeout: 3000 });
    
    // Verify onboarding is marked as completed
    const completed = await page.evaluate(() => {
      return localStorage.getItem("speed-reading-onboarding-completed") === "true";
    });
    expect(completed).toBe(true);
  });

  test("should show step indicators correctly", async ({ page }) => {
    await page.goto("/");

    // Wait for onboarding to appear
    const onboarding = page.locator('[data-testid="onboarding"]');
    await expect(onboarding).toBeVisible({ timeout: 10000 });
    
    // Verify step indicators are visible (3 dots)
    const stepIndicators = page.locator('[data-testid="onboarding"] .h-2.rounded-full');
    const count = await stepIndicators.count();
    expect(count).toBeGreaterThanOrEqual(3);
  });
});
