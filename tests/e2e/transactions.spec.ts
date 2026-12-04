import { expect, test, type Page } from '@playwright/test';

async function startApp(page: Page) {
  await page.goto('/');
  await page.getByLabel('Currency', { exact: true }).fill('USD');
  await page.getByRole('button', { name: /Start tracking/ }).click();
  await expect(page.getByRole('heading', { name: 'Monthly overview' })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Transactions', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: 'Transactions', exact: true })).toBeVisible();
}

function nextLeapDay() {
  let year = new Date().getFullYear() + 1;
  while (year % 4 !== 0 || (year % 100 === 0 && year % 400 !== 0)) year += 1;
  return { leapDate: `${year}-02-29`, followingDate: `${year}-03-01`, year };
}

async function createTransaction(
  page: Page,
  amount: string,
  date?: string,
  kind: 'expense' | 'income' = 'expense',
) {
  const add = page.getByRole('button', { name: /Add transaction/ }).first();
  await add.click();
  if (kind === 'income') await page.getByRole('button', { name: 'Income', exact: true }).click();
  await page.getByLabel('Amount').fill(amount);
  if (date) await page.getByLabel('Date').fill(date);
  await page
    .getByRole('dialog')
    .getByLabel('Category')
    .selectOption(kind === 'income' ? 'salary' : 'food');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByRole('status')).toContainText('Transaction saved');
}

test('creates, moves between months, survives reload and confirms deletion', async ({ page }) => {
  await startApp(page);
  await createTransaction(page, '48.25');
  await expect(page.locator('.transaction-table tbody tr')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.transaction-table tbody tr')).toHaveCount(1);

  const { leapDate, followingDate, year } = nextLeapDay();
  await page.getByRole('button', { name: /Edit Food transaction/ }).click();
  await page.getByLabel('Date').fill(leapDate);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('button', { name: 'View that month' })).toBeVisible();
  await page.getByRole('button', { name: 'View that month' }).click();
  await expect(page.getByText(`Feb 29, ${year}`)).toBeVisible();

  await page.getByRole('button', { name: /Edit Food transaction/ }).click();
  await page.getByLabel('Date').fill(followingDate);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toContainText('Transaction saved');
  await expect(page.getByRole('button', { name: 'View that month' })).toBeVisible();
  await page.getByRole('button', { name: 'View that month' }).click();
  await expect(page.getByText(`Mar 1, ${year}`)).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: /Delete Food transaction/ }).click();
  await expect(page.getByRole('status')).toContainText('Transaction deleted');
  await expect(page.getByText('No transactions yet')).toBeVisible();
});

for (const { currency, amount, expected } of [
  { currency: 'JPY', amount: '123', expected: '123' },
  { currency: 'USD', amount: '123.4', expected: '123.40' },
  { currency: 'KWD', amount: '123.004', expected: '123.004' },
]) {
  test(`editing a ${currency} transaction preserves its exact amount`, async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Currency', { exact: true }).fill(currency);
    await page.getByRole('button', { name: /Start tracking/ }).click();
    await expect(page.getByRole('heading', { name: 'Monthly overview' })).toBeVisible();
    await page.goto('/transactions');
    await createTransaction(page, amount);
    await page.getByRole('button', { name: /Edit Food transaction/ }).click();
    await expect(page.getByLabel('Amount')).toHaveValue(expected);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByRole('status')).toContainText('Transaction saved');
    await page.getByRole('button', { name: /Edit Food transaction/ }).click();
    await expect(page.getByLabel('Amount')).toHaveValue(expected);
  });
}

test('exports exact stored transaction and budget amounts', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Currency', { exact: true }).fill('USD');
  await page.getByRole('button', { name: /Start tracking/ }).click();
  await expect(page.getByRole('heading', { name: 'Monthly overview' })).toBeVisible();
  await page.goto('/transactions');
  await createTransaction(page, '9007199254740993.12');
  await page.goto('/budgets');
  await page
    .locator('[aria-labelledby="budget-food"]')
    .getByRole('button', { name: 'Set limit' })
    .click();
  await page.getByLabel('Monthly limit (USD)').fill('9007199254740993.13');
  await page.getByRole('button', { name: 'Save limit' }).click();
  await expect(page.getByText('Food budget saved')).toBeVisible();
  await page.goto('/transactions');
  const downloadWait = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  const stream = await (await downloadWait).createReadStream();
  if (!stream) throw new Error('Expected the browser to provide the exported file.');
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
    transactions: Array<{ amountMinor: string }>;
    budgets: Array<{ amountMinor: string }>;
  };
  expect(payload.transactions[0].amountMinor).toBe('900719925474099312');
  expect(payload.budgets[0].amountMinor).toBe('900719925474099313');
});

test('filters income and expenses and exports exact bigint minor-unit strings', async ({
  page,
}) => {
  await startApp(page);
  await createTransaction(page, '999999999999999999.99');
  await createTransaction(page, '750.00', undefined, 'income');
  await expect(page.getByText('2 transactions in')).toBeVisible();
  await page.getByLabel('Type').selectOption('expense');
  await expect(page.getByText('1 transaction in')).toBeVisible();
  await page.getByRole('combobox', { name: 'Category' }).selectOption('food');
  await expect(page.locator('.transaction-table tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByText('2 transactions in')).toBeVisible();

  const downloadWait = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  const download = await downloadWait;
  const stream = await download.createReadStream();
  if (!stream) throw new Error('Expected the browser to provide the exported file.');
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
    transactions: Array<{ amountMinor: string }>;
  };
  expect(payload.transactions.find((item) => item.amountMinor.length > 10)?.amountMinor).toBe(
    '99999999999999999999',
  );
});

test('paginates transaction history without dropping rows', async ({ page }) => {
  test.setTimeout(90_000);
  await startApp(page);
  for (let count = 0; count < 21; count += 1) {
    await page
      .getByRole('button', { name: /Add transaction/ })
      .first()
      .click();
    await page.getByLabel('Amount').fill(`${count + 1}.00`);
    await page.getByRole('button', { name: 'Save transaction' }).click();
  }
  await expect(page.getByText('Page 1 of 2')).toBeVisible();
  await expect(page.locator('.transaction-table tbody tr')).toHaveCount(20);
  await page
    .getByRole('navigation', { name: 'Transaction pages' })
    .getByRole('button', { name: 'Next', exact: true })
    .click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await expect(page.locator('.transaction-table tbody tr')).toHaveCount(1);
});

test('a stale edit from another tab is rejected without losing the user’s changes', async ({
  page,
  context,
}) => {
  await startApp(page);
  await createTransaction(page, '18.50');
  const secondTab = await context.newPage();
  await secondTab.goto('/transactions');
  await expect(secondTab.getByRole('button', { name: /Edit Food transaction/ })).toBeVisible();

  await page.getByRole('button', { name: /Edit Food transaction/ }).click();
  await secondTab.getByRole('button', { name: /Edit Food transaction/ }).click();
  await page.getByLabel('Note').fill('Saved from the first tab');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('status')).toContainText('Transaction saved');
  await secondTab.getByLabel('Note').fill('Unsaved competing change');
  await secondTab.getByRole('button', { name: 'Save changes' }).click();
  await expect(secondTab.getByRole('alert')).toContainText('changed in another tab');
  await expect(secondTab.getByLabel('Note')).toHaveValue('Unsaved competing change');
});

test('keeps entered financial values out of the URL, console and network requests', async ({
  page,
}) => {
  await startApp(page);
  const privateMarker = 'private-transaction-marker-7129';
  const requests: string[] = [];
  const consoleOutput: string[] = [];
  page.on('request', (request) => requests.push(`${request.url()} ${request.postData() ?? ''}`));
  page.on('console', (message) => consoleOutput.push(message.text()));
  await page
    .getByRole('button', { name: /Add transaction/ })
    .first()
    .click();
  await page.getByLabel('Amount').fill('1234.56');
  await page.getByLabel('Note').fill(privateMarker);
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByRole('status')).toContainText('Transaction saved');
  expect(page.url()).not.toContain(privateMarker);
  expect(page.url()).not.toContain('1234.56');
  expect(new URL(page.url()).search).toBe('');
  expect(await page.title()).not.toContain(privateMarker);
  expect(await page.title()).not.toContain('1234.56');
  expect(requests.join('\n')).not.toContain(privateMarker);
  expect(requests.join('\n')).not.toContain('1234.56');
  expect(consoleOutput.join('\n')).not.toContain(privateMarker);
  expect(consoleOutput.join('\n')).not.toContain('1234.56');
});

test('shows an accessible amount error and keeps the entry form open', async ({ page }) => {
  await startApp(page);
  await page
    .getByRole('button', { name: /Add transaction/ })
    .first()
    .click();
  await page.getByLabel('Amount').fill('2.001');
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByRole('alert')).toContainText('decimal places');
  await expect(page.getByRole('heading', { name: 'Add transaction' })).toBeVisible();
});

test('prepared users can save within 60 seconds at a 390px mobile viewport', async ({ page }) => {
  await startApp(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const started = Date.now();
  await createTransaction(page, '25.50');
  expect(Date.now() - started).toBeLessThan(60_000);
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width);
});
