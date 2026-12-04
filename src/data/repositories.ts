import type { CategoryBudget, Category, Settings, Transaction } from '../domain/models';
import { db } from './db';
import { decodeBudget, decodeTransaction, encodeBudget, encodeTransaction } from './records';

export const settingsRepository = {
  get: () => db.settings.get('primary'),
  save: (settings: Settings) => db.settings.put(settings),
};

export const categoryRepository = {
  all: () => db.categories.orderBy('sortOrder').toArray(),
  save: (category: Category) => db.categories.put(category),
};

export const transactionRepository = {
  all: async () => (await db.transactions.toArray()).map(decodeTransaction),
  count: () => db.transactions.count(),
  save: (record: Transaction) => db.transactions.put(encodeTransaction(record)),
};

export const budgetRepository = {
  all: async () => (await db.budgets.toArray()).map(decodeBudget),
  count: () => db.budgets.count(),
  save: (record: CategoryBudget) => db.budgets.put(encodeBudget(record)),
};
