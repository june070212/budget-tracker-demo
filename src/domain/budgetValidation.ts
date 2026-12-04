import type { Category } from './models';
import { isValidMonth } from './dates';
import { parseMoney } from './money';

export interface BudgetInput {
  month: string;
  categoryId: string;
  amount: string;
}

export function validateBudgetInput(
  input: BudgetInput,
  categories: Category[],
  currency: string,
): string | undefined {
  if (!isValidMonth(input.month)) return 'Choose a valid calendar month.';
  const category = categories.find(
    (item) => item.id === input.categoryId && item.kind === 'expense',
  );
  if (!category) return 'Choose a valid expense category.';
  try {
    if (parseMoney(input.amount, currency) <= BigInt('0'))
      return 'Budget limit must be greater than zero.';
  } catch (error) {
    return error instanceof Error ? error.message : 'Enter a valid budget amount.';
  }
  return undefined;
}
