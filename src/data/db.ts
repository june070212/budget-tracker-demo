import Dexie, { type Table } from 'dexie';
import type { Category, Settings } from '../domain/models';
import type { StoredBudget, StoredTransaction } from './records';

export class BudgetDatabase extends Dexie {
  settings!: Table<Settings, string>;
  categories!: Table<Category, string>;
  transactions!: Table<StoredTransaction, string>;
  budgets!: Table<StoredBudget, string>;

  constructor() {
    super('budget-tracker-local');
    this.version(1).stores({
      settings: 'id',
      categories: 'id, kind, sortOrder',
      transactions: 'id, date, categoryId, kind, [date+categoryId]',
      budgets: 'id, month, categoryId, &[month+categoryId]',
    });
    this.version(2)
      .stores({
        settings: 'id',
        categories: 'id, kind, sortOrder',
        transactions: 'id, date, categoryId, kind, [date+categoryId]',
        budgets: 'id, month, categoryId, &[month+categoryId]',
      })
      .upgrade((transaction) =>
        transaction
          .table('transactions')
          .toCollection()
          .modify((record: { revision?: number }) => {
            record.revision ??= 1;
          }),
      );
  }
}

export const db = new BudgetDatabase();

export const SEEDED_CATEGORIES: Category[] = [
  { id: 'salary', name: 'Salary', kind: 'income', seeded: true, sortOrder: 1 },
  { id: 'other-income', name: 'Other income', kind: 'income', seeded: true, sortOrder: 2 },
  { id: 'housing', name: 'Housing', kind: 'expense', seeded: true, sortOrder: 10 },
  { id: 'food', name: 'Food', kind: 'expense', seeded: true, sortOrder: 11 },
  { id: 'transport', name: 'Transport', kind: 'expense', seeded: true, sortOrder: 12 },
  { id: 'utilities', name: 'Utilities', kind: 'expense', seeded: true, sortOrder: 13 },
  { id: 'health', name: 'Health', kind: 'expense', seeded: true, sortOrder: 14 },
  { id: 'shopping', name: 'Shopping', kind: 'expense', seeded: true, sortOrder: 15 },
  { id: 'entertainment', name: 'Entertainment', kind: 'expense', seeded: true, sortOrder: 16 },
  { id: 'other-expense', name: 'Other expense', kind: 'expense', seeded: true, sortOrder: 17 },
];
