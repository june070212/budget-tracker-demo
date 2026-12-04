import { expect, test } from '@playwright/test';

async function initializeApplication(page: import('@playwright/test').Page) {
  await page.goto('/');
  await expect(page.getByRole('combobox', { name: 'Currency' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Currency' }).fill('USD');
  await page.getByRole('button', { name: /Start tracking/ }).click();
  await expect(page.getByRole('heading', { name: 'Monthly overview' })).toBeVisible();
}

test('application services persist exact financial records in native browser IndexedDB', async ({
  page,
}) => {
  await initializeApplication(page);
  await page.goto('/transactions');
  await page
    .getByRole('button', { name: /Add transaction/ })
    .first()
    .click();
  await page.getByLabel('Amount').fill('1234.56');
  await page.getByRole('dialog').getByLabel('Category').selectOption('food');
  await page.getByLabel('Note').fill('integration test private note');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByRole('status')).toContainText('Transaction saved');

  const persisted = await page.evaluate(
    () =>
      new Promise<{
        stores: string[];
        transactions: Array<{ amountMinor: string; note: string; kind: string }>;
      }>((resolve, reject) => {
        const request = indexedDB.open('budget-tracker-local');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const stores = Array.from(database.objectStoreNames);
          const transaction = database.transaction(['transactions'], 'readonly');
          const records = transaction.objectStore('transactions').getAll();
          records.onerror = () => reject(records.error);
          records.onsuccess = () => {
            resolve({
              stores,
              transactions: records.result as Array<{
                amountMinor: string;
                note: string;
                kind: string;
              }>,
            });
            database.close();
          };
        };
      }),
  );

  expect(persisted.stores).toEqual(
    expect.arrayContaining(['settings', 'categories', 'transactions', 'budgets']),
  );
  expect(persisted.transactions).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        amountMinor: '123456',
        note: 'integration test private note',
        kind: 'expense',
      }),
    ]),
  );

  await page.reload();
  await expect(page.getByText('integration test private note')).toBeVisible();
});

test('storage denial is reported instead of pretending records were saved', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(globalThis, 'indexedDB', { value: undefined }),
  );
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Browser storage isn’t available');
  await expect(page.getByRole('button', { name: 'Retry storage check' })).toBeVisible();
});
