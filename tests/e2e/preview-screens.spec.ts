import { expect, test } from '@playwright/test';

async function finishSetup(page: import('@playwright/test').Page) {
  await page.goto('/setup');
  await page.getByLabel('Currency', { exact: true }).fill('USD');
  await page.getByRole('button', { name: /Start tracking/ }).click();
  await expect(page.getByRole('heading', { name: 'Monthly overview' })).toBeVisible();
}

test('approved setup and all primary preview screens are reachable in the shared navigation', async ({
  page,
}) => {
  await page.goto('/setup');
  await expect(
    page.getByRole('heading', { name: 'A clearer picture of your money.' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', {
      name: /Your records stay in this browser\.\s*No account or bank connection needed\./,
    }),
  ).toBeVisible();
  await page.getByLabel('Currency', { exact: true }).fill('USD');
  await page.getByRole('button', { name: /Start tracking/ }).click();
  await expect(page.getByRole('heading', { name: 'Monthly overview' })).toBeVisible();

  const screens = [
    { path: '/transactions', heading: 'Transactions' },
    { path: '/budgets', heading: 'Category budgets' },
    { path: '/reports', heading: 'Spending reports' },
    { path: '/settings', heading: 'Settings and backup' },
    { path: '/', heading: 'Monthly overview' },
  ];
  for (const screen of screens) {
    await page.goto(screen.path);
    await expect(page.getByRole('heading', { name: screen.heading, exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).first()).toBeVisible();
    await expect(
      page.locator('.sidebar:visible, .mobile-header:visible').getByText('Stored on this device'),
    ).toBeVisible();
  }
});

test('mobile shell keeps navigation and page content within the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await finishSetup(page);
  await page.goto('/reports');
  await expect(page.getByRole('heading', { name: 'Spending reports' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).last()).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});
