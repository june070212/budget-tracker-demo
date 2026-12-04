import type { Category, Transaction } from './models';
import { isValidMonth, shiftMonth } from './dates';

export interface CategorySpend {
  categoryId: string;
  categoryName: string;
  sortOrder: number;
  amountMinor: bigint;
  percentageBasisPoints: bigint;
}

export interface MonthlyReport {
  month: string;
  incomeMinor: bigint;
  expensesMinor: bigint;
  savingsMinor: bigint;
  savingsRateBasisPoints?: bigint;
  categories: CategorySpend[];
  topCategories: CategorySpend[];
}

export interface MonthlySeriesPoint {
  month: string;
  incomeMinor: bigint;
  expensesMinor: bigint;
}

export function calculateMonthlyReport(
  month: string,
  categories: Category[],
  transactions: Transaction[],
): MonthlyReport {
  if (!isValidMonth(month)) throw new Error('Month must be a valid YYYY-MM value.');
  let incomeMinor = BigInt('0');
  let expensesMinor = BigInt('0');
  const categoryAmounts = new Map<string, bigint>();
  for (const transaction of transactions) {
    if (!transaction.date.startsWith(month)) continue;
    if (transaction.kind === 'income') incomeMinor += transaction.amountMinor;
    else {
      expensesMinor += transaction.amountMinor;
      categoryAmounts.set(
        transaction.categoryId,
        (categoryAmounts.get(transaction.categoryId) ?? BigInt('0')) + transaction.amountMinor,
      );
    }
  }
  const categoryById = new Map(
    categories.filter((item) => item.kind === 'expense').map((item) => [item.id, item]),
  );
  const categorySpending = [...categoryAmounts.entries()]
    .map(([categoryId, amountMinor]) => {
      const category = categoryById.get(categoryId);
      return {
        categoryId,
        categoryName: category?.name ?? 'Unavailable category',
        sortOrder: category?.sortOrder ?? Number.MAX_SAFE_INTEGER,
        amountMinor,
        percentageBasisPoints:
          expensesMinor === BigInt('0')
            ? BigInt('0')
            : percentageBasisPoints(amountMinor, expensesMinor),
      };
    })
    .sort((a, b) =>
      a.amountMinor === b.amountMinor
        ? a.sortOrder - b.sortOrder || a.categoryId.localeCompare(b.categoryId)
        : a.amountMinor > b.amountMinor
          ? -1
          : 1,
    );
  const savingsMinor = incomeMinor - expensesMinor;
  return {
    month,
    incomeMinor,
    expensesMinor,
    savingsMinor,
    savingsRateBasisPoints:
      incomeMinor === BigInt('0')
        ? undefined
        : signedPercentageBasisPoints(savingsMinor, incomeMinor),
    categories: categorySpending,
    topCategories: categorySpending.slice(0, 3),
  };
}

export function calculateMonthlySeries(
  selectedMonth: string,
  transactions: Transaction[],
  count = 6,
): MonthlySeriesPoint[] {
  if (!isValidMonth(selectedMonth)) throw new Error('Month must be a valid YYYY-MM value.');
  if (!Number.isInteger(count) || count < 1 || count > 120)
    throw new RangeError('Series length must be between 1 and 120 months.');
  const months = Array.from({ length: count }, (_, index) =>
    shiftMonth(selectedMonth, index - count + 1),
  );
  const totals = new Map(
    months.map((month) => [month, { incomeMinor: BigInt('0'), expensesMinor: BigInt('0') }]),
  );
  for (const transaction of transactions) {
    const total = totals.get(transaction.date.slice(0, 7));
    if (!total) continue;
    if (transaction.kind === 'income') total.incomeMinor += transaction.amountMinor;
    else total.expensesMinor += transaction.amountMinor;
  }
  return months.map((month) => ({ month, ...totals.get(month)! }));
}

function signedPercentageBasisPoints(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < BigInt('0');
  const absolute = negative ? -numerator : numerator;
  const rounded = (absolute * BigInt('10000') + denominator / BigInt('2')) / denominator;
  return negative ? -rounded : rounded;
}

function percentageBasisPoints(numerator: bigint, denominator: bigint): bigint {
  return (numerator * BigInt('10000') + denominator / BigInt('2')) / denominator;
}

export function formatSavingsRate(basisPoints?: bigint): string {
  if (basisPoints === undefined) return 'Not available';
  const negative = basisPoints < BigInt('0');
  const absolute = negative ? -basisPoints : basisPoints;
  return `${negative ? '−' : ''}${absolute / BigInt('100')}.${(absolute % BigInt('100')).toString().padStart(2, '0')}%`;
}

/** Converts a ratio to bounded SVG-safe geometry without converting source amounts to Number. */
export function boundedRatio(numerator: bigint, denominator: bigint): number {
  if (denominator <= BigInt('0') || numerator <= BigInt('0')) return 0;
  const scale = BigInt('1000000000000');
  const scaled = numerator >= denominator ? scale : (numerator * scale) / denominator;
  return Number(scaled) / Number(scale);
}
