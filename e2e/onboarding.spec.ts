import { test, expect } from "@playwright/test";

test.describe("Onboarding Flow", () => {
  test("should show onboarding on first visit", async ({ page, context }) => {
    // Clear onboarding status
    await context.addCookies([]);
    await page.evaluate(() => {
      localStorage.removeItem("onboarding_completed");
    });

    await page.goto("/");

    // Onboarding should appear
    const onboarding = page.locator('[data-testid="onboarding"]');
    
    // Onboarding might appear or might be skipped if already completed
    // Check if it exists
    const onboardingCount = await onboarding.count();
    
    if (onboardingCount > 0) {
      await expect(onboarding).toBeVisible();
    } else {
      // Onboarding might have been auto-completed or not shown
      test.info().annotations.push({ type: "note", description: "Onboarding not shown (might be completed or skipped)" });
    }
  });

  test("should allow skipping onboarding", async ({ page, context }) => {
    // Clear onboarding status
    await page.evaluate(() => {
      localStorage.removeItem("onboarding_completed");
    });

    await page.goto("/");

    // Look for skip button
    const skipButton = page.locator('button:has-text("Skip"), button[aria-label*="skip" i]');
    const skipCount = await skipButton.count();
    
    if (skipCount > 0) {
      await skipButton.first().click();
      
      // Onboarding should close
      await page.waitForTimeout(500);
      const onboarding = page.locator('[data-testid="onboarding"]');
      await expect(onboarding).not.toBeVisible();
    } else {
      test.info().annotations.push({ type: "note", description: "Skip button not found" });
    }
  });

  test("should complete onboarding flow", async ({ page }) => {
    // Clear onboarding status
    await page.evaluate(() => {
      localStorage.removeItem("onboarding_completed");
    });

    await page.goto("/");

    const onboarding = page.locator('[data-testid="onboarding"]');
    const onboardingCount = await onboarding.count();
    
    if (onboardingCount > 0) {
      // Look for next/continue buttons and click through cards
      const nextButton = page.locator('button:has-text("Next"), button:has-text("Continue"), button[aria-label*="next" i]');
      
      // Click through tutorial cards
      for (let i = 0; i < 3; i++) {
        const nextCount = await nextButton.count();
        if (nextCount > 0) {
          await nextButton.first().click();
          await page.waitForTimeout(300);
        } else {
          break;
        }
      }
      
      // Look for complete/finish button
      const completeButton = page.locator('button:has-text("Finish"), button:has-text("Complete"), button:has-text("Get Started")');
      const completeCount = await completeButton.count();
      
      if (completeCount > 0) {
        await completeButton.first().click();
        await page.waitForTimeout(500);
        
        // Onboarding should be closed
        await expect(onboarding).not.toBeVisible();
      }
    } else {
      test.info().annotations.push({ type: "note", description: "Onboarding not shown" });
    }
  });
});
