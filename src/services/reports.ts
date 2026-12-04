import { db } from '../data/db';
import { decodeBudget, decodeTransaction } from '../data/records';
import type { CategoryBudget, Category, Transaction } from '../domain/models';
import { calculateBudgetProgress, type CategoryBudgetProgress } from '../domain/budgets';
import {
  calculateMonthlyReport,
  calculateMonthlySeries,
  type MonthlyReport,
  type MonthlySeriesPoint,
} from '../domain/reports';
import { isValidMonth } from '../domain/dates';

export interface ReportSnapshot {
  report: MonthlyReport;
  series: MonthlySeriesPoint[];
  categories: Category[];
  budgetProgress: CategoryBudgetProgress[];
  transactions: Transaction[];
}

/** Reads all report inputs atomically so the recap, category breakdown and series share one snapshot. */
export async function getReportSnapshot(month: string): Promise<ReportSnapshot> {
  if (!isValidMonth(month)) throw new Error('Month must be a valid YYYY-MM value.');
  const [storedCategories, storedBudgets, storedTransactions] = await db.transaction(
    'r',
    db.categories,
    db.budgets,
    db.transactions,
    () =>
      Promise.all([
        db.categories.orderBy('sortOrder').toArray(),
        db.budgets.toArray(),
        db.transactions.toArray(),
      ]),
  );
  const transactions = storedTransactions.map(decodeTransaction);
  const budgets: CategoryBudget[] = storedBudgets.map(decodeBudget);
  return {
    report: calculateMonthlyReport(month, storedCategories, transactions),
    series: calculateMonthlySeries(month, transactions),
    categories: storedCategories,
    budgetProgress: calculateBudgetProgress(month, storedCategories, budgets, transactions),
    transactions: transactions.filter((item) => item.date.startsWith(month)),
  };
}
