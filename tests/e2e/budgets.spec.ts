import { expect, test, type Page } from '@playwright/test';

async function startApp(page: Page) {
  await page.goto('/');
  await page.getByLabel('Currency', { exact: true }).fill('USD');
  await page.getByRole('button', { name: /Start tracking/ }).click();
  await expect(page.getByRole('heading', { name: 'Monthly overview' })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Budgets', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Category budgets' })).toBeVisible();
}

test('creates, edits and deletes a monthly limit using keyboard controls', async ({ page }) => {
  await startApp(page);
  const foodCard = page.locator('[aria-labelledby="budget-food"]');
  await expect(foodCard.getByText('Unbudgeted')).toBeVisible();
  const setLimit = foodCard.getByRole('button', { name: 'Set limit' });
  await setLimit.focus();
  await page.keyboard.press('Enter');
  const editor = page.getByLabel('Monthly limit (USD)');
  await editor.fill('100.00');
  await editor.press('Tab');
  await page.keyboard.press('Enter');
  await expect(foodCard.getByText('Within budget')).toBeVisible();
  await expect(foodCard.getByText('$100.00', { exact: true })).toBeVisible();

  await foodCard.getByRole('button', { name: 'Edit limit' }).focus();
  await page.keyboard.press('Enter');
  await page.getByLabel('New monthly limit (USD)').fill('125.00');
  await page.getByRole('button', { name: 'Save limit' }).focus();
  await page.keyboard.press('Enter');
  await expect(foodCard.getByText('$125.00', { exact: true })).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await foodCard.getByRole('button', { name: 'Delete budget' }).focus();
  await page.keyboard.press('Enter');
  await expect(foodCard.getByText('Unbudgeted')).toBeVisible();
});

test('refreshes spent progress from transactions and starts each month without inherited limits', async ({
  page,
}) => {
  await startApp(page);
  const foodCard = page.locator('[aria-labelledby="budget-food"]');
  await foodCard.getByRole('button', { name: 'Set limit' }).click();
  await page.getByLabel('Monthly limit (USD)').fill('100.00');
  await page.getByRole('button', { name: 'Save limit' }).click();
  await expect(foodCard.getByText('Within budget')).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Transactions', exact: true })
    .click();
  await page
    .getByRole('button', { name: /Add transaction/ })
    .first()
    .click();
  await page.getByLabel('Amount').fill('80.00');
  await page.getByRole('dialog').getByLabel('Category').selectOption('food');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Budgets', exact: true })
    .click();
  await expect(
    page.locator('[aria-labelledby="budget-food"]').getByText('Approaching limit'),
  ).toBeVisible();
  await expect(
    page.locator('[aria-labelledby="budget-food"]').getByText('$80.00', { exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Next month' }).click();
  const nextFood = page.locator('[aria-labelledby="budget-food"]');
  await expect(nextFood.getByText('Unbudgeted')).toBeVisible();
  await expect(nextFood.getByText('$0.00', { exact: true })).toBeVisible();
});

test('another tab receives progress updates after transaction create, edit and delete', async ({
  page,
  context,
}) => {
  await startApp(page);
  const foodCard = page.locator('[aria-labelledby="budget-food"]');
  await foodCard.getByRole('button', { name: 'Set limit' }).click();
  await page.getByLabel('Monthly limit (USD)').fill('100.00');
  await page.getByRole('button', { name: 'Save limit' }).click();

  const otherTab = await context.newPage();
  await otherTab.goto('/budgets');
  const otherFood = otherTab.locator('[aria-labelledby="budget-food"]');
  await expect(otherFood.getByText('Within budget')).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Transactions', exact: true })
    .click();
  await page
    .getByRole('button', { name: /Add transaction/ })
    .first()
    .click();
  await page.getByLabel('Amount').fill('80.00');
  await page.getByRole('dialog').getByLabel('Category').selectOption('food');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(otherFood.getByText('Approaching limit')).toBeVisible();
  await expect(otherFood.getByText('$80.00', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: /Edit Food transaction/ }).click();
  await page.getByLabel('Amount').fill('60.00');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(otherFood.getByText('Within budget')).toBeVisible();
  await expect(otherFood.getByText('$60.00', { exact: true })).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: /Delete Food transaction/ }).click();
  await expect(otherFood.getByText('$0.00', { exact: true })).toBeVisible();
});
