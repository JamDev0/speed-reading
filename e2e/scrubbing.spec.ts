import { test, expect } from "@playwright/test";
import { dismissOnboardingAndCalibration, loadTextAndWaitForReader } from "./helpers";

const SAMPLE_TEXT = "This is a test sentence. This is another sentence. And here is a third one. This is a fourth sentence. Finally, this is the last sentence.";

test.describe("Scrubbing Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    
    // Clear onboarding and calibration status to ensure consistent test state
    await page.evaluate(() => {
      localStorage.removeItem("onboarding_completed");
      localStorage.removeItem("calibration_completed");
      localStorage.removeItem("calibration_skipped");
    });
    
    // Reload to apply the change
    await page.reload();
    
    // Dismiss onboarding and calibration if they appear
    await dismissOnboardingAndCalibration(page);
    
    // Load text and wait for reader
    await loadTextAndWaitForReader(page, SAMPLE_TEXT);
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
