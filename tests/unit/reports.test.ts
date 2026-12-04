import { describe, expect, it } from 'vitest';
import type { Category, Transaction } from '../../src/domain/models';
import {
  calculateMonthlyReport,
  calculateMonthlySeries,
  boundedRatio,
  formatSavingsRate,
} from '../../src/domain/reports';
import { formatMoney } from '../../src/domain/money';

const categories: Category[] = [
  { id: 'food', name: 'Food', kind: 'expense', seeded: true, sortOrder: 1 },
  { id: 'housing', name: 'Housing', kind: 'expense', seeded: true, sortOrder: 2 },
  { id: 'salary', name: 'Salary', kind: 'income', seeded: true, sortOrder: 3 },
];
function txn(
  id: string,
  monthDay: string,
  kind: 'income' | 'expense',
  amountMinor: bigint,
  categoryId = kind === 'income' ? 'salary' : 'food',
): Transaction {
  return {
    id,
    kind,
    amountMinor,
    categoryId,
    date: monthDay,
    note: '',
    createdAt: '',
    updatedAt: '',
    revision: 1,
  };
}

describe('exact monthly reports', () => {
  it('returns deterministic empty and zero-income summaries', () => {
    const empty = calculateMonthlyReport('2025-12', categories, []);
    expect(empty).toMatchObject({
      incomeMinor: 0n,
      expensesMinor: 0n,
      savingsMinor: 0n,
      savingsRateBasisPoints: undefined,
      categories: [],
      topCategories: [],
    });
    const expenseOnly = calculateMonthlyReport('2025-12', categories, [
      txn('e', '2025-12-31', 'expense', 123n),
    ]);
    expect(expenseOnly.savingsMinor).toBe(-123n);
    expect(expenseOnly.savingsRateBasisPoints).toBeUndefined();
    expect(formatSavingsRate(expenseOnly.savingsRateBasisPoints)).toBe('Not available');
  });

  it('aggregates month boundaries, top three categories and negative savings exactly', () => {
    const values = [
      txn('old', '2025-11-30', 'expense', 999n),
      txn('end', '2025-12-31', 'income', 1000n),
      txn('food', '2025-12-02', 'expense', 700n),
      txn('home', '2025-12-03', 'expense', 500n, 'housing'),
      txn('extra', '2025-12-04', 'expense', 900n, 'other'),
      txn('next', '2026-01-01', 'income', 4000n),
    ];
    const report = calculateMonthlyReport('2025-12', categories, values);
    expect(report.incomeMinor).toBe(1000n);
    expect(report.expensesMinor).toBe(2100n);
    expect(report.savingsMinor).toBe(-1100n);
    expect(formatSavingsRate(report.savingsRateBasisPoints)).toBe('−110.00%');
    expect(report.topCategories.map((item) => item.categoryId)).toEqual([
      'other',
      'food',
      'housing',
    ]);
    expect(report.categories[0].percentageBasisPoints).toBe(4286n);
  });

  it('keeps totals beyond Number.MAX_SAFE_INTEGER exact and series in calendar order', () => {
    const giant = BigInt('90071992547409930000000000000001');
    const transactions = [
      txn('i1', '2026-01-01', 'income', giant),
      txn('i2', '2026-01-31', 'income', 1n),
      txn('e', '2025-12-31', 'expense', giant),
    ];
    const report = calculateMonthlyReport('2026-01', categories, transactions);
    expect(report.incomeMinor).toBe(giant + 1n);
    expect(report.expensesMinor).toBe(0n);
    const series = calculateMonthlySeries('2026-01', transactions);
    expect(series.map((item) => item.month)).toEqual([
      '2025-08',
      '2025-09',
      '2025-10',
      '2025-11',
      '2025-12',
      '2026-01',
    ]);
    expect(series[4].expensesMinor).toBe(giant);
    expect(series[5].incomeMinor).toBe(giant + 1n);
  });

  it('formats JPY and KWD reporting values without converting minor units to Number', () => {
    const jpy = calculateMonthlyReport('2026-02', categories, [
      txn('j', '2026-02-01', 'income', 123456789012345678901n),
    ]);
    const kwd = calculateMonthlyReport('2026-02', categories, [
      txn('k', '2026-02-01', 'income', 123456789012345678901n),
    ]);
    expect(jpy.incomeMinor).toBe(123456789012345678901n);
    expect(kwd.incomeMinor).toBe(123456789012345678901n);
    expect(jpy.savingsMinor).toBe(123456789012345678901n);
    expect(kwd.savingsMinor).toBe(123456789012345678901n);
    expect(formatMoney(jpy.incomeMinor, 'JPY', 'en-US')).toContain('123,456,789,012,345,678,901');
    expect(formatMoney(12345n, 'KWD', 'en-US')).toContain('12.345');
  });

  it('bounds SVG ratios for zero and extreme category differences', () => {
    const huge = BigInt('1' + '0'.repeat(100));
    expect(boundedRatio(0n, huge)).toBe(0);
    const smallShare = boundedRatio(1n, huge);
    const largeShare = boundedRatio(huge, huge + 1n);
    expect(Number.isFinite(smallShare)).toBe(true);
    expect(smallShare).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(largeShare)).toBe(true);
    expect(largeShare).toBeGreaterThan(0.99);
    const report = calculateMonthlyReport('2026-02', categories, [
      txn('small', '2026-02-01', 'expense', 1n),
      txn('large', '2026-02-02', 'expense', huge, 'housing'),
    ]);
    expect(report.categories.map((item) => item.amountMinor)).toEqual([huge, 1n]);
    expect(report.categories[1].percentageBasisPoints).toBe(0n);
  });
});
