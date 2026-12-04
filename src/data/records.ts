import { isValidDate, isValidMonth } from '../domain/dates';
import type { CategoryBudget, Transaction } from '../domain/models';

export type StoredTransaction = Omit<Transaction, 'amountMinor'> & { amountMinor: string };
export type StoredBudget = Omit<CategoryBudget, 'amountMinor'> & { amountMinor: string };

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}
function nonempty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
function validAmount(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value))
    throw new Error(`Stored ${label} amount is invalid.`);
}

export function encodeTransaction(record: Transaction): StoredTransaction {
  return { ...record, amountMinor: record.amountMinor.toString() };
}

export function decodeTransaction(record: StoredTransaction): Transaction {
  if (!record || typeof record !== 'object')
    throw new Error('Stored transaction record is invalid.');
  validAmount(record.amountMinor, 'transaction');
  if (!nonempty(record.id) || !nonempty(record.categoryId) || !isValidDate(record.date))
    throw new Error('Stored transaction fields are invalid.');
  if (record.kind !== 'income' && record.kind !== 'expense')
    throw new Error('Stored transaction type is invalid.');
  if (typeof record.note !== 'string' || record.note.length > 500)
    throw new Error('Stored transaction note is invalid.');
  if (!isTimestamp(record.createdAt) || !isTimestamp(record.updatedAt))
    throw new Error('Stored transaction timestamps are invalid.');
  const revision = Number((record as StoredTransaction & { revision?: number }).revision ?? 1);
  if (!Number.isSafeInteger(revision) || revision < 1)
    throw new Error('Stored transaction revision is invalid.');
  return { ...record, revision, amountMinor: BigInt(record.amountMinor) };
}

export function encodeBudget(record: CategoryBudget): StoredBudget {
  return { ...record, amountMinor: record.amountMinor.toString() };
}

export function decodeBudget(record: StoredBudget): CategoryBudget {
  if (!record || typeof record !== 'object') throw new Error('Stored budget record is invalid.');
  validAmount(record.amountMinor, 'budget');
  if (!nonempty(record.id) || !nonempty(record.categoryId) || !isValidMonth(record.month))
    throw new Error('Stored budget fields are invalid.');
  if (!isTimestamp(record.createdAt) || !isTimestamp(record.updatedAt))
    throw new Error('Stored budget timestamps are invalid.');
  return { ...record, amountMinor: BigInt(record.amountMinor) };
}
