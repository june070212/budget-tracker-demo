import type { Category, CategoryBudget, Transaction } from './models';
import { isValidMonth } from './dates';

export type BudgetStatus = 'unbudgeted' | 'within' | 'approaching' | 'at-limit' | 'over';

export interface CategoryBudgetProgress {
  category: Category;
  budget?: CategoryBudget;
  spentMinor: bigint;
  remainingMinor?: bigint;
  overageMinor?: bigint;
  percentBasisPoints?: bigint;
  status: BudgetStatus;
}

export function calculateBudgetProgress(
  month: string,
  categories: Category[],
  budgets: CategoryBudget[],
  transactions: Transaction[],
): CategoryBudgetProgress[] {
  if (!isValidMonth(month)) throw new Error('Month must be a valid YYYY-MM value.');
  const expenses = categories.filter((category) => category.kind === 'expense');
  return expenses.map((category) => {
    const budget = budgets.find((item) => item.month === month && item.categoryId === category.id);
    const spentMinor = transactions.reduce(
      (total, transaction) =>
        transaction.kind === 'expense' &&
        transaction.categoryId === category.id &&
        transaction.date.startsWith(month)
          ? total + transaction.amountMinor
          : total,
      BigInt('0'),
    );
    if (!budget) return { category, spentMinor, status: 'unbudgeted' };
    if (budget.amountMinor <= BigInt('0'))
      throw new Error('Stored budget limits must be positive.');
    const percentBasisPoints = (spentMinor * BigInt('10000')) / budget.amountMinor;
    const remaining = budget.amountMinor - spentMinor;
    const status: BudgetStatus =
      remaining < BigInt('0')
        ? 'over'
        : remaining === BigInt('0')
          ? 'at-limit'
          : spentMinor * BigInt('100') >= budget.amountMinor * BigInt('80')
            ? 'approaching'
            : 'within';
    return {
      category,
      budget,
      spentMinor,
      remainingMinor: remaining > BigInt('0') ? remaining : undefined,
      overageMinor: remaining < BigInt('0') ? -remaining : undefined,
      percentBasisPoints,
      status,
    };
  });
}

export function budgetPercentLabel(basisPoints: bigint): string {
  const whole = basisPoints / BigInt('100');
  const fraction = (basisPoints % BigInt('100')).toString().padStart(2, '0');
  return `${whole}.${fraction}%`;
}

export function budgetInputValue(amountMinor: bigint, fractionDigits: number): string {
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 3)
    throw new RangeError('Unsupported currency precision.');
  const scale = BigInt(`1${'0'.repeat(fractionDigits)}`);
  const whole = amountMinor / scale;
  if (fractionDigits === 0) return whole.toString();
  return `${whole}.${(amountMinor % scale).toString().padStart(fractionDigits, '0')}`;
}
