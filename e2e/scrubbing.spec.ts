import { test, expect } from "@playwright/test";

const SAMPLE_TEXT = "This is a test sentence. This is another sentence. And here is a third one. This is a fourth sentence. Finally, this is the last sentence.";

test.describe("Scrubbing Flow", () => {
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
    
    // Wait for textarea and load text (with fallback selector)
    await expect(page.locator('[data-testid="text-input"], textarea')).toBeVisible({ timeout: 10000 });
    const textarea = page.locator('[data-testid="text-input"], textarea').first();
    await textarea.fill(SAMPLE_TEXT);
    await textarea.press("Enter");

    // Wait for reader
    await expect(page.locator('[data-testid="reader-display"]')).toBeVisible({ timeout: 5000 });
  });

  test("should enter scrub mode on press-and-hold", async ({ page }) => {
    const thumbZone = page.locator('[data-testid="thumb-zone"]');
    
    // Press and hold in thumb zone
    await thumbZone.hover({ position: { x: 100, y: 100 } });
    await page.mouse.down();
    
    // Wait for hold threshold (160ms) + some buffer
    await page.waitForTimeout(200);
    
    // Drag horizontally to activate scrub
    await page.mouse.move(150, 100);
    await page.waitForTimeout(100);
    
    // Verify scrub mode activated (context overlay should appear)
    const contextOverlay = page.locator('[data-testid="context-overlay"]');
    await expect(contextOverlay).toBeVisible({ timeout: 1000 });
    
    // Release
    await page.mouse.up();
  });

  test("should show context lines during scrubbing", async ({ page }) => {
    const thumbZone = page.locator('[data-testid="thumb-zone"]');
    
    // Enter scrub mode
    await thumbZone.hover({ position: { x: 100, y: 100 } });
    await page.mouse.down();
    await page.waitForTimeout(200);
    await page.mouse.move(150, 100);
    await page.waitForTimeout(100);
    
    // Verify context overlay shows context lines
    const contextOverlay = page.locator('[data-testid="context-overlay"]');
    await expect(contextOverlay).toBeVisible();
    
    // Context should contain text
    const contextText = await contextOverlay.textContent();
    expect(contextText).toBeTruthy();
    expect(contextText!.length).toBeGreaterThan(0);
    
    // Release
    await page.mouse.up();
  });

  test("should hide context overlay when scrubbing ends", async ({ page }) => {
    const thumbZone = page.locator('[data-testid="thumb-zone"]');
    
    // Enter scrub mode
    await thumbZone.hover({ position: { x: 100, y: 100 } });
    await page.mouse.down();
    await page.waitForTimeout(200);
    await page.mouse.move(150, 100);
    await page.waitForTimeout(100);
    
    // Verify overlay visible
    const contextOverlay = page.locator('[data-testid="context-overlay"]');
    await expect(contextOverlay).toBeVisible();
    
    // Release to exit scrub mode
    await page.mouse.up();
    await page.waitForTimeout(200);
    
    // Verify overlay hidden
    await expect(contextOverlay).not.toBeVisible();
  });
});
