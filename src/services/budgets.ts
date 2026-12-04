import { db } from '../data/db';
import { decodeBudget, decodeTransaction, encodeBudget } from '../data/records';
import type { CategoryBudget, Category } from '../domain/models';
import { parseMoney } from '../domain/money';
import { calculateBudgetProgress, type CategoryBudgetProgress } from '../domain/budgets';
import { isValidMonth } from '../domain/dates';
import { validateBudgetInput, type BudgetInput } from '../domain/budgetValidation';

export async function saveMonthlyBudget(
  input: BudgetInput,
  categories: Category[],
  currency: string,
): Promise<CategoryBudget> {
  const validation = validateBudgetInput(input, categories, currency);
  if (validation) throw new Error(validation);
  const category = categories.find(
    (item) => item.id === input.categoryId && item.kind === 'expense',
  );
  if (!category) throw new Error('Choose a valid expense category.');
  const amountMinor = parseMoney(input.amount, currency);
  const now = new Date().toISOString();
  return db.transaction('rw', db.budgets, db.categories, async () => {
    const storedCategory = await db.categories.get(category.id);
    if (!storedCategory || storedCategory.kind !== 'expense')
      throw new Error('This category is no longer available. Reload and try again.');
    const existing = await db.budgets
      .where('[month+categoryId]')
      .equals([input.month, input.categoryId])
      .first();
    const next: CategoryBudget = existing
      ? { ...decodeBudget(existing), amountMinor, updatedAt: now }
      : {
          id: crypto.randomUUID(),
          month: input.month,
          categoryId: input.categoryId,
          amountMinor,
          createdAt: now,
          updatedAt: now,
        };
    await db.budgets.put(encodeBudget(next));
    return next;
  });
}

export async function deleteMonthlyBudget(month: string, categoryId: string): Promise<void> {
  if (!isValidMonth(month)) throw new Error('Month must be a valid YYYY-MM value.');
  await db.transaction('rw', db.budgets, async () => {
    const budget = await db.budgets.where('[month+categoryId]').equals([month, categoryId]).first();
    if (budget) await db.budgets.delete(budget.id);
  });
}

export async function getMonthlyBudgetProgress(month: string): Promise<CategoryBudgetProgress[]> {
  if (!isValidMonth(month)) throw new Error('Month must be a valid YYYY-MM value.');
  const [categories, storedBudgets, storedTransactions] = await Promise.all([
    db.categories.orderBy('sortOrder').toArray(),
    db.budgets.where('month').equals(month).toArray(),
    db.transactions.toArray(),
  ]);
  const budgets = storedBudgets.map(decodeBudget);
  const transactions = storedTransactions.map(decodeTransaction);
  return calculateBudgetProgress(month, categories, budgets, transactions);
}
