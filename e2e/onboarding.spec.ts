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
    
    // Press down in the center of thumb zone (same approach as scrubbing test)
    await thumbZone.hover({ position: { x: thumbZoneBox.width / 2, y: thumbZoneBox.height / 2 } });
    await page.mouse.down();
    
    // Wait for hold threshold (160ms) for playback to start
    await page.waitForTimeout(200);
    
    // Wait for 2 seconds of playback to complete step 1
    // The interval checks every 100ms, so we need at least 2000ms + some buffer
    await page.waitForTimeout(2200);
    
    // Verify step 2 is shown (scrubbing step)
    // The card expands when step changes, so wait for step 2 title
    // Check for either the title or the collapsed text "Drag left/right to scrub"
    const step2Title = page.locator('text="Scrub Through Text"');
    const step2Collapsed = page.locator('text="Drag left/right to scrub"');
    await expect(step2Title.or(step2Collapsed)).toBeVisible({ timeout: 3000 });
    
    // Step 2: Enter scrubbing mode (press-and-hold + drag)
    // Already holding, now drag horizontally to enter scrub mode
    await page.mouse.move(thumbZoneBox.x + thumbZoneBox.width / 2 + 50, thumbZoneBox.y + thumbZoneBox.height / 2);
    await page.waitForTimeout(200);
    
    // Verify scrubbing mode activated (context overlay should appear)
    const contextOverlay = page.locator('[data-testid="context-overlay"]');
    await expect(contextOverlay).toBeVisible({ timeout: 1000 });
    
    // Keep scrubbing through at least 5 words to complete step 2
    // Continue dragging to scrub through words (drag further to move more words)
    // Each drag movement advances word index, so drag multiple times
    for (let i = 0; i < 6; i++) {
      await page.mouse.move(thumbZoneBox.x + thumbZoneBox.width / 2 + 100 + (i * 20), thumbZoneBox.y + thumbZoneBox.height / 2);
      await page.waitForTimeout(100); // Small delay between movements
    }
    
    // Wait a bit for step completion to be detected
    await page.waitForTimeout(300);
    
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
    
    // Wait a bit for step 3 to initialize (initialWpm to be set)
    await page.waitForTimeout(300);
    
    // Find WPM slider and adjust it
    const wpmSlider = page.locator('input[type="range"]').first();
    await expect(wpmSlider).toBeVisible();
    
    // Get current value and adjust it
    const currentValue = await wpmSlider.inputValue();
    const newValue = String(parseInt(currentValue) + 50); // Increase by 50 WPM
    await wpmSlider.fill(newValue);
    
    // Trigger change event to ensure state updates
    await wpmSlider.dispatchEvent('change');
    await page.waitForTimeout(200); // Allow state to update
    
    // Wait for WPM adjustment to be detected and onboarding to complete
    // Step 3 has a 1 second delay before completing, so wait at least that long
    await expect(onboarding).not.toBeVisible({ timeout: 4000 });
    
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
