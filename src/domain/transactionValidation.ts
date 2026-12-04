import type { Category, TransactionKind } from './models';
import { isValidDate } from './dates';
import { parseMoney } from './money';

export const TRANSACTION_NOTE_LIMIT = 500;

export interface TransactionInput {
  kind: TransactionKind;
  amount: string;
  categoryId: string;
  date: string;
  note: string;
}

export type TransactionFieldErrors = Partial<Record<keyof TransactionInput, string>>;

export function validateTransactionInput(
  input: TransactionInput,
  categories: Category[],
  currency: string,
): TransactionFieldErrors {
  const errors: TransactionFieldErrors = {};
  try {
    if (!input.amount.trim()) throw new Error('Enter an amount.');
    const amount = parseMoney(input.amount, currency);
    if (amount <= BigInt('0')) throw new Error('Amount must be greater than zero.');
  } catch (error) {
    errors.amount = error instanceof Error ? error.message : 'Enter a valid amount.';
  }
  if (!input.categoryId) errors.categoryId = 'Choose a category.';
  else if (
    !categories.some((category) => category.id === input.categoryId && category.kind === input.kind)
  ) {
    errors.categoryId = 'Choose a category for this transaction type.';
  }
  if (!input.date) errors.date = 'Choose a date.';
  else if (!isValidDate(input.date)) errors.date = 'Enter a valid calendar date.';
  if (input.note.length > TRANSACTION_NOTE_LIMIT)
    errors.note = `Note must be ${TRANSACTION_NOTE_LIMIT} characters or fewer.`;
  return errors;
}
