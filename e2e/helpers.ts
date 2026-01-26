import { Page, expect } from "@playwright/test";

/**
 * Helper function to dismiss onboarding and calibration if they appear
 * This ensures tests start with a clean state
 */
export async function dismissOnboardingAndCalibration(page: Page) {
  // Wait for page to be interactive
  await page.waitForLoadState("domcontentloaded");
  
  // Handle onboarding if it appears
  const onboarding = page.locator('[data-testid="onboarding"]');
  try {
    await onboarding.waitFor({ state: "visible", timeout: 5000 });
    // Onboarding is visible, skip it
    const skipButton = page.locator('button:has-text("Skip"), button[aria-label*="skip" i]');
    await skipButton.first().waitFor({ state: "visible", timeout: 2000 });
    await skipButton.first().click();
    // Wait for onboarding to be fully dismissed
    await onboarding.waitFor({ state: "hidden", timeout: 5000 });
  } catch (e) {
    // Onboarding didn't appear or already dismissed, continue
  }
  
  // Handle calibration if it appears (after onboarding)
  const calibration = page.locator('[data-testid="calibration"]');
  try {
    await calibration.waitFor({ state: "visible", timeout: 3000 });
    // Calibration is visible, skip it
    const skipButton = page.locator('button:has-text("Skip"), button[aria-label*="skip" i]');
    const skipButtonCount = await skipButton.count();
    if (skipButtonCount > 0) {
      await skipButton.first().waitFor({ state: "visible", timeout: 2000 });
      await skipButton.first().click();
      // Wait for calibration to be fully dismissed
      await calibration.waitFor({ state: "hidden", timeout: 5000 });
    } else {
      // If no skip button, calibration might be in a state where we need to complete it
      // For tests, we'll just wait a bit and check if it's still there
      await page.waitForTimeout(1000);
    }
  } catch (e) {
    // Calibration didn't appear or already dismissed, continue
  }
}

/**
 * Helper function to wait for text input to be ready
 */
export async function waitForTextInput(page: Page) {
  await expect(page.locator('[data-testid="text-input"], textarea')).toBeVisible({ timeout: 10000 });
}

/**
 * Helper function to load text and wait for reader display
 * This handles tokenization timing properly
 */
export async function loadTextAndWaitForReader(page: Page, text: string) {
  // Wait for text input to be visible
  await waitForTextInput(page);
  
  // Fill text in the textarea
  const textarea = page.locator('[data-testid="text-input"], textarea').first();
  await textarea.fill(text);
  
  // Click the "Start Reading" button to submit the form
  // Note: Enter in textarea creates a newline, doesn't submit the form
  const submitButton = page.locator('button:has-text("Start Reading")');
  await expect(submitButton).toBeVisible({ timeout: 5000 });
  await submitButton.click();
  
  // Wait for tokenization to complete and reader to appear
  // Increased timeout to account for Web Worker tokenization
  await expect(page.locator('[data-testid="reader-display"]')).toBeVisible({ timeout: 15000 });
  
  // Additional wait to ensure tokenization is fully complete
  await page.waitForTimeout(500);
}
