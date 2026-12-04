import { expect, test } from '@playwright/test';

test('first-run currency setup opens the empty local overview', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/setup$/);
  await page.getByRole('searchbox', { name: 'Currency' }).fill('USD');
  await expect(page.getByText('2 decimal places')).toBeVisible();
  await page.getByLabel('Number and date format').selectOption('en-GB');
  await page.getByRole('button', { name: /Start tracking/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Your monthly overview' })).toBeVisible();
});

test('shows a useful error when browser storage is unavailable', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(globalThis, 'indexedDB', { value: undefined }),
  );
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Browser storage isn’t available');
  await expect(page.getByRole('button', { name: 'Retry storage check' })).toBeVisible();
});

test('explains that exact amounts require BigInt support', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(globalThis, 'BigInt', { value: undefined }));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('can’t handle exact money amounts');
});
