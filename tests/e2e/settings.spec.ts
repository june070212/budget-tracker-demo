import { expect, test, type Page } from '@playwright/test';

async function startApp(page: Page) {
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'Currency' }).fill('USD');
  await page.getByLabel('Number and date format').selectOption('en-US');
  await page.getByRole('button', { name: /Start tracking/ }).click();
  await expect(page.getByRole('heading', { name: 'Your monthly overview' })).toBeVisible();
}

test('settings explain browser-local storage and prepare a private JSON download', async ({
  page,
}) => {
  await startApp(page);
  await page.goto('/settings');
  await expect(page.getByText('Saved in this browser only')).toBeVisible();
  await expect(page.getByText(/does not guarantee offline operation/i)).toBeVisible();
  await expect(page.getByText(/Importing or restoring backups is not available/i)).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^budget-tracker-\d{4}-\d{2}-\d{2}\.json$/);
  await expect(page.getByRole('status')).toContainText('Export prepared');
});

test('export failure shows a retry action and does not erase browser data', async ({ page }) => {
  await startApp(page);
  await page.goto('/settings');
  await page.evaluate(() => {
    URL.createObjectURL = () => {
      throw new Error('synthetic download failure');
    };
  });
  await page.getByRole('button', { name: 'Export JSON' }).click();
  await expect(page.getByRole('alert')).toContainText('Export could not be prepared');
  await expect(page.getByRole('button', { name: 'Retry export' })).toBeVisible();
  await expect(page.getByText('Saved in this browser only')).toBeVisible();
});

test('currency selection locks when a monthly budget exists', async ({ page }) => {
  await startApp(page);
  await page.evaluate(async () => {
    const request = indexedDB.open('budget-tracker-local');
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction('budgets', 'readwrite');
    transaction.objectStore('budgets').put({
      id: '2026-11:food',
      month: '2026-11',
      categoryId: 'food',
      amountMinor: '10000',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    });
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error('Transaction aborted'));
    });
    database.close();
  });
  await page.goto('/settings');
  await expect(page.getByLabel('Budget currency')).toBeDisabled();
  await expect(
    page.getByText(/Currency is locked after a transaction or monthly budget/i),
  ).toBeVisible();
  await expect(page.getByText(/No conversion is performed/i).first()).toBeVisible();
});

test('typed erase confirms once and resets another open tab without sharing records', async ({
  context,
  page,
}) => {
  await startApp(page);
  const secondTab = await context.newPage();
  await secondTab.goto('/');
  await expect(secondTab.getByRole('heading', { name: 'Your monthly overview' })).toBeVisible();
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Erase all local data' }).click();
  const dialog = page.getByRole('dialog', { name: 'Erase all local data?' });
  await dialog.getByLabel(/Type DELETE to confirm/).fill('DELETE');
  await dialog.getByRole('button', { name: 'Permanently erase' }).click();
  await expect(page).toHaveURL(/\/setup$/);
  await expect(secondTab).toHaveURL(/\/setup$/);
  await expect(secondTab.getByRole('heading', { name: /A clearer picture/ })).toBeVisible();
});
