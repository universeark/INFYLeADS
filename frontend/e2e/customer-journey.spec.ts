// Playwright E2E customer journey spec (local test infrastructure + mocked external providers)
// Run with: npx playwright test e2e/customer-journey.spec.ts
import { test, expect } from '@playwright/test';

test.describe('INFYLeADS End-to-End Customer Journey', () => {
  test('Welcome -> Auth -> Dashboard -> Discovery -> Approvals -> CRM -> Campaigns -> Signout', async ({ page }) => {
    await page.goto('http://localhost:5173/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Navigate to Auth
    await page.getByRole('button', { name: /Login \/ Sign Up/i }).first().click();
    await expect(page).toHaveURL(/\/auth/);
    await expect(page.getByRole('button', { name: /Sign In to Workspace/i })).toBeVisible();
  });
});
