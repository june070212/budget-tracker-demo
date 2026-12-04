import { expect, test, type Page } from '@playwright/test';

async function chooseCurrency(page: Page, code: 'USD' | 'JPY' | 'KWD' = 'USD') {
  await page.goto('/');
  await page.getByLabel('Currency', { exact: true }).fill(code);
  await page.getByRole('button', { name: /Start tracking/ }).click();
  await expect(page.getByRole('heading', { name: 'Monthly overview' })).toBeVisible();
}

async function addTransaction(
  page: Page,
  amount: string,
  options: { date?: string; kind?: 'expense' | 'income'; category?: string } = {},
) {
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Transactions', exact: true })
    .click();
  await page
    .getByRole('button', { name: /Add transaction/ })
    .first()
    .click();
  if (options.kind === 'income')
    await page.getByRole('button', { name: 'Income', exact: true }).click();
  await page.getByLabel('Amount').fill(amount);
  await page
    .getByRole('dialog')
    .getByLabel('Category')
    .selectOption(options.category ?? (options.kind === 'income' ? 'salary' : 'food'));
  if (options.date) await page.getByLabel('Date').fill(options.date);
  await page.getByRole('button', { name: 'Save transaction' }).click();
  await expect(page.getByRole('status')).toContainText('Transaction saved');
}

async function localMonthDates(page: Page) {
  return page.evaluate(() => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousLast = new Date(now.getFullYear(), now.getMonth(), 0);
    const pad = (value: number) => String(value).padStart(2, '0');
    const key = (date: Date) =>
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return { previousLast: key(previousLast), currentFirst: key(first) };
  });
}

for (const zone of [
  { name: 'UTC-12', timezoneId: 'Etc/GMT+12' },
  { name: 'UTC+14', timezoneId: 'Pacific/Kiritimati' },
]) {
  test.describe(`calendar-month reports in ${zone.name}`, () => {
    test.use({ timezoneId: zone.timezoneId });

    test('keeps dates on either side of local month start in their exact calendar months', async ({
      page,
    }) => {
      await chooseCurrency(page);
      const dates = await localMonthDates(page);
      await addTransaction(page, '11.00', { date: dates.previousLast });
      await addTransaction(page, '22.00', { date: dates.currentFirst, category: 'housing' });
      await page
        .getByRole('navigation', { name: 'Main navigation' })
        .getByRole('link', { name: 'Reports', exact: true })
        .click();

      const metrics = page.locator('.report-metrics article');
      await expect(metrics.nth(1)).toContainText('22.00');
      await expect(metrics.nth(2)).toContainText('-$22.00');
      await expect(metrics.nth(3)).toContainText('Not available');
      await page
        .getByRole('button', { name: 'View data table: six month income and expenses' })
        .click();
      await expect(page.locator('#monthly-chart-table')).toContainText('22.00');
      await expect(page.locator('#monthly-chart-table')).toContainText('11.00');

      await page.getByRole('button', { name: 'Previous month' }).first().click();
      await expect(metrics.nth(1)).toContainText('11.00');
      await expect(metrics.nth(1)).not.toContainText('22.00');
      await expect(
        page.getByRole('img', { name: /Six month chart of income and expenses/ }),
      ).toBeVisible();
    });
  });
}

test('shows exact monthly snapshots, negative savings, category ranking and accessible chart tables', async ({
  page,
}) => {
  await chooseCurrency(page);
  await addTransaction(page, '9007199254740993.00', { category: 'housing' });
  await addTransaction(page, '0.01', { category: 'food' });
  await addTransaction(page, '0.02', { category: 'transport' });
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Reports', exact: true })
    .click();

  const metrics = page.locator('.report-metrics article');
  await expect(metrics.nth(1)).toContainText('9,007,199,254,740,993.03');
  await expect(metrics.nth(2)).toContainText('-$9,007,199,254,740,993.03');
  await expect(metrics.nth(3)).toContainText('Not available');
  await expect(page.getByText(/no income recorded/i)).toBeVisible();
  await expect(page.getByRole('img', { name: /expense categories totaling/ })).toBeVisible();

  await page.getByRole('button', { name: 'View data table: category spending' }).click();
  const categoryTable = page.locator('#category-chart-table');
  await expect(categoryTable).toContainText('9,007,199,254,740,993.00');
  await expect(categoryTable).toContainText('0.01');
  await expect(categoryTable).toContainText('0.02');
  await expect(categoryTable.locator('tbody tr')).toHaveCount(3);
  await expect(categoryTable.locator('tbody tr').nth(0)).toContainText('Housing');
  await expect(categoryTable.locator('tbody tr').nth(1)).toContainText('Transport');
  await expect(categoryTable.locator('tbody tr').nth(2)).toContainText('Food');
  const pieGeometry = await page
    .locator('.pie-visual circle[stroke-dasharray]')
    .evaluateAll((circles) =>
      circles.map((circle) =>
        (circle.getAttribute('stroke-dasharray') ?? '').split(/\s+/).map(Number),
      ),
    );
  expect(pieGeometry.length).toBe(3);
  expect(pieGeometry.flat().every((value) => Number.isFinite(value) && value >= 0)).toBe(true);
  const barHeights = await page
    .locator('.bar-chart-wrap rect')
    .evaluateAll((bars) => bars.map((bar) => Number(bar.getAttribute('height'))));
  expect(
    barHeights.every((height) => Number.isFinite(height) && height >= 0 && height <= 142),
  ).toBe(true);
});

test('reports JPY whole-unit totals without rounding', async ({ page }) => {
  await chooseCurrency(page, 'JPY');
  await addTransaction(page, '9007199254740993', { category: 'housing' });
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Reports', exact: true })
    .click();
  await expect(page.locator('.report-metrics article').nth(1)).toContainText(
    '9,007,199,254,740,993',
  );
  await page.getByRole('button', { name: 'View data table: category spending' }).click();
  await expect(page.locator('#category-chart-table')).toContainText('9,007,199,254,740,993');
});

test('reports KWD three-decimal income, expenses, savings and rate exactly', async ({ page }) => {
  await chooseCurrency(page, 'KWD');
  await addTransaction(page, '1.234', { category: 'housing' });
  await addTransaction(page, '5.678', { kind: 'income', category: 'salary' });
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Reports', exact: true })
    .click();
  const metrics = page.locator('.report-metrics article');
  await expect(metrics.nth(0)).toContainText('5.678');
  await expect(metrics.nth(1)).toContainText('1.234');
  await expect(metrics.nth(2)).toContainText('4.444');
  await expect(metrics.nth(3)).toContainText('78.27%');
});

test('renders deterministic empty-month chart and zero-income explanations', async ({ page }) => {
  await chooseCurrency(page);
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Reports', exact: true })
    .click();
  await expect(page.getByText(/No expenses recorded this month/)).toBeVisible();
  await expect(page.locator('.report-metrics article').nth(3)).toContainText('Not available');
  await expect(page.locator('.coverage-banner')).toContainText(
    'Totals reflect recorded transactions only.',
  );
  await page
    .getByRole('button', { name: 'View data table: six month income and expenses' })
    .click();
  await expect(page.locator('#monthly-chart-table tbody tr')).toHaveCount(6);
});
