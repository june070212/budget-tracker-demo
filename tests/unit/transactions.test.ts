import { describe, expect, it } from 'vitest';
import type { Category } from '../../src/domain/models';
import { isValidDate } from '../../src/domain/dates';
import { validateTransactionInput } from '../../src/domain/transactionValidation';
import { parseMoney } from '../../src/domain/money';

const categories: Category[] = [
  { id: 'food', name: 'Food', kind: 'expense', seeded: true, sortOrder: 1 },
  { id: 'salary', name: 'Salary', kind: 'income', seeded: true, sortOrder: 2 },
];
const base = {
  kind: 'expense' as const,
  amount: '12.34',
  categoryId: 'food',
  date: '2032-02-29',
  note: '',
};

describe('manual transaction input', () => {
  it('accepts leap days and future dates without timezone conversion', () => {
    expect(isValidDate('2032-02-29')).toBe(true);
    expect(validateTransactionInput(base, categories, 'USD')).toEqual({});
  });

  it('rejects invalid calendar days, zero, negative and excess precision', () => {
    expect(
      validateTransactionInput({ ...base, date: '2032-02-30' }, categories, 'USD').date,
    ).toContain('valid calendar');
    expect(validateTransactionInput({ ...base, amount: '' }, categories, 'USD').amount).toContain(
      'Enter an amount',
    );
    expect(validateTransactionInput({ ...base, amount: '0' }, categories, 'USD').amount).toContain(
      'greater than zero',
    );
    expect(
      validateTransactionInput({ ...base, amount: '-1' }, categories, 'USD').amount,
    ).toBeTruthy();
    expect(
      validateTransactionInput({ ...base, amount: '1.001' }, categories, 'USD').amount,
    ).toContain('decimal places');
  });

  it('requires a category of the selected type and enforces the note length', () => {
    expect(
      validateTransactionInput({ ...base, categoryId: 'salary' }, categories, 'USD').categoryId,
    ).toContain('category for this transaction type');
    expect(
      validateTransactionInput({ ...base, categoryId: '' }, categories, 'USD').categoryId,
    ).toContain('Choose a category');
    expect(
      validateTransactionInput({ ...base, note: 'x'.repeat(501) }, categories, 'USD').note,
    ).toContain('500');
  });

  it('keeps large amount parsing in exact bigint minor units', () => {
    expect(parseMoney('999999999999999999.99', 'USD')).toBe(BigInt('99999999999999999999'));
    expect(parseMoney('25', 'JPY')).toBe(BigInt('25'));
  });
});
