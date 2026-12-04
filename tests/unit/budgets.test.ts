import { describe, expect, it } from 'vitest';
import type { Category, CategoryBudget, Transaction } from '../../src/domain/models';
import {
  budgetInputValue,
  budgetPercentLabel,
  calculateBudgetProgress,
} from '../../src/domain/budgets';
import { validateBudgetInput } from '../../src/domain/budgetValidation';

const food: Category = { id: 'food', name: 'Food', kind: 'expense', seeded: true, sortOrder: 1 };
const housing: Category = {
  id: 'housing',
  name: 'Housing',
  kind: 'expense',
  seeded: true,
  sortOrder: 2,
};
const income: Category = {
  id: 'salary',
  name: 'Salary',
  kind: 'income',
  seeded: true,
  sortOrder: 3,
};
const categories = [food, housing, income];
const budget = (
  month: string,
  categoryId = 'food',
  amountMinor = BigInt('10000'),
): CategoryBudget => ({
  id: `${month}-${categoryId}`,
  month,
  categoryId,
  amountMinor,
  createdAt: '',
  updatedAt: '',
});
const expense = (amountMinor: bigint, month = '2026-03', categoryId = 'food'): Transaction => ({
  id: `${month}-${amountMinor}`,
  kind: 'expense',
  amountMinor,
  categoryId,
  date: `${month}-12`,
  note: '',
  createdAt: '',
  updatedAt: '',
  revision: 1,
});

function foodStatus(spentMinor: bigint) {
  return calculateBudgetProgress(
    '2026-03',
    categories,
    [budget('2026-03')],
    [expense(spentMinor)],
  )[0];
}

describe('monthly category budget progress', () => {
  it('uses exact minor units for each warning boundary', () => {
    expect(foodStatus(BigInt('7999')).status).toBe('within');
    expect(foodStatus(BigInt('8000')).status).toBe('approaching');
    expect(foodStatus(BigInt('9999')).status).toBe('approaching');
    expect(foodStatus(BigInt('10000')).status).toBe('at-limit');
    expect(foodStatus(BigInt('10001')).status).toBe('over');
    expect(foodStatus(BigInt('10001')).overageMinor).toBe(BigInt('1'));
  });

  it('keeps category limits independent between months and never carries over overspending', () => {
    const march = calculateBudgetProgress(
      '2026-03',
      categories,
      [budget('2026-03', 'food', BigInt('5000'))],
      [expense(BigInt('6000'))],
    );
    const april = calculateBudgetProgress(
      '2026-04',
      categories,
      [budget('2026-04', 'food', BigInt('9000'))],
      [expense(BigInt('1000'), '2026-03')],
    );
    expect(march[0].status).toBe('over');
    expect(april[0].status).toBe('within');
    expect(april[0].spentMinor).toBe(BigInt('0'));
    expect(april[0].budget?.amountMinor).toBe(BigInt('9000'));
  });

  it('validates positive limits, supported precision, months and expense categories', () => {
    const valid = { month: '2026-03', categoryId: 'food', amount: '10.25' };
    expect(validateBudgetInput(valid, categories, 'USD')).toBeUndefined();
    expect(validateBudgetInput({ ...valid, amount: '0' }, categories, 'USD')).toContain(
      'greater than zero',
    );
    expect(validateBudgetInput({ ...valid, amount: '10.251' }, categories, 'USD')).toContain(
      'decimal places',
    );
    expect(validateBudgetInput({ ...valid, month: '2026-13' }, categories, 'USD')).toContain(
      'calendar month',
    );
    expect(validateBudgetInput({ ...valid, categoryId: 'salary' }, categories, 'USD')).toContain(
      'expense category',
    );
  });

  it('represents categories without limits as unbudgeted, not healthy or zero-percent budgets', () => {
    const rows = calculateBudgetProgress('2026-03', categories, [], [expense(BigInt('4500'))]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ status: 'unbudgeted', spentMinor: BigInt('4500') });
    expect(rows[0].budget).toBeUndefined();
    expect(rows[0].percentBasisPoints).toBeUndefined();
    expect(rows[1]).toMatchObject({ status: 'unbudgeted', spentMinor: BigInt('0') });
    expect(rows[1].percentBasisPoints).toBeUndefined();
  });

  it('formats exact progress percentages and minor units, rejecting unsupported precision', () => {
    expect(budgetPercentLabel(BigInt('12345'))).toBe('123.45%');
    expect(budgetInputValue(BigInt('1234'), 2)).toBe('12.34');
    expect(budgetInputValue(BigInt('25'), 0)).toBe('25');
    expect(budgetInputValue(BigInt('1234'), 3)).toBe('1.234');
    expect(() => budgetInputValue(BigInt('1'), 4)).toThrow(/precision/);
    expect(() => calculateBudgetProgress('2026-13', categories, [], [])).toThrow(/YYYY-MM/);
  });
});
