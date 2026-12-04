import { db } from '../data/db';
import { decodeTransaction, encodeTransaction } from '../data/records';
import type { Category, Transaction } from '../domain/models';
import { parseMoney } from '../domain/money';
import { validateTransactionInput, type TransactionInput } from '../domain/transactionValidation';

export const TRANSACTION_PAGE_SIZE = 20;

export class StaleTransactionError extends Error {
  constructor() {
    super('This transaction changed in another tab. Reload the latest version before saving.');
    this.name = 'StaleTransactionError';
  }
}

export async function saveTransaction(
  input: TransactionInput,
  categories: Category[],
  currency: string,
  existing?: Transaction,
): Promise<Transaction> {
  const errors = validateTransactionInput(input, categories, currency);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  const category = categories.find(
    (item) => item.id === input.categoryId && item.kind === input.kind,
  );
  if (!category) throw new Error('Choose a valid category for this transaction type.');
  const now = new Date().toISOString();
  const amountMinor = parseMoney(input.amount, currency);
  return db.transaction('rw', db.transactions, db.categories, async () => {
    const storedCategory = await db.categories.get(category.id);
    if (!storedCategory || storedCategory.kind !== input.kind)
      throw new Error('This category is no longer available. Reload and try again.');
    let next: Transaction;
    if (existing) {
      const stored = await db.transactions.get(existing.id);
      if (!stored) throw new StaleTransactionError();
      const current = decodeTransaction(stored);
      if ((current.revision ?? 1) !== (existing.revision ?? 1)) throw new StaleTransactionError();
      next = {
        ...existing,
        kind: input.kind,
        amountMinor,
        categoryId: input.categoryId,
        date: input.date,
        note: input.note,
        revision: (current.revision ?? 1) + 1,
        updatedAt: now,
      };
    } else {
      next = {
        id: crypto.randomUUID(),
        kind: input.kind,
        amountMinor,
        categoryId: input.categoryId,
        date: input.date,
        note: input.note,
        revision: 1,
        createdAt: now,
        updatedAt: now,
      };
    }
    await db.transactions.put(encodeTransaction(next));
    return next;
  });
}

export async function deleteTransaction(id: string, expectedRevision: number): Promise<void> {
  await db.transaction('rw', db.transactions, async () => {
    const stored = await db.transactions.get(id);
    if (!stored) return;
    const current = decodeTransaction(stored);
    if ((current.revision ?? 1) !== expectedRevision) throw new StaleTransactionError();
    await db.transactions.delete(id);
  });
}
