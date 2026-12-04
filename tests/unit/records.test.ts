import { describe, expect, it } from 'vitest';
import {
  decodeBudget,
  decodeTransaction,
  encodeBudget,
  encodeTransaction,
  type StoredBudget,
  type StoredTransaction,
} from '../../src/data/records';

const transaction: StoredTransaction = {
  id: 'txn-1',
  kind: 'expense',
  amountMinor: '1234',
  categoryId: 'food',
  date: '2026-03-04',
  note: 'Groceries',
  createdAt: '2026-03-04T10:00:00.000Z',
  updatedAt: '2026-03-04T10:00:00.000Z',
  revision: 1,
};
const budget: StoredBudget = {
  id: '2026-03:food',
  month: '2026-03',
  categoryId: 'food',
  amountMinor: '8000',
  createdAt: '2026-03-01T10:00:00.000Z',
  updatedAt: '2026-03-01T10:00:00.000Z',
};

describe('stored record codecs', () => {
  it('round-trips exact integer strings without Number conversion', () => {
    const amount = BigInt('900719925474099312345');
    const result = decodeTransaction(encodeTransaction({ ...transaction, amountMinor: amount }));
    expect(result.amountMinor).toBe(amount);
  });

  it('rejects invalid transaction amounts, dates, types, notes and revisions', () => {
    expect(() => decodeTransaction({ ...transaction, amountMinor: '1.2' })).toThrow(/amount/);
    expect(() => decodeTransaction({ ...transaction, date: '2026-02-30' })).toThrow(/fields/);
    expect(() =>
      decodeTransaction({ ...transaction, kind: 'transfer' } as unknown as StoredTransaction),
    ).toThrow(/type/);
    expect(() => decodeTransaction({ ...transaction, note: 'x'.repeat(501) })).toThrow(/note/);
    expect(() => decodeTransaction({ ...transaction, revision: 0 })).toThrow(/revision/);
  });

  it('rejects invalid monthly budgets and non-positive amounts', () => {
    expect(() => decodeBudget({ ...budget, amountMinor: '0' })).toThrow(/amount/);
    expect(() => decodeBudget({ ...budget, month: '2026-13' })).toThrow(/fields/);
    expect(decodeBudget(encodeBudget({ ...budget, amountMinor: BigInt('123') }))).toMatchObject({
      amountMinor: BigInt('123'),
    });
  });

  it('rejects malformed, partially missing or unsafe stored values without coercion', () => {
    expect(() => decodeTransaction(null as unknown as StoredTransaction)).toThrow(
      /record is invalid/,
    );
    expect(() => decodeTransaction({ ...transaction, amountMinor: '0002' })).toThrow(/amount/);
    expect(() => decodeTransaction({ ...transaction, createdAt: 'not-a-date' })).toThrow(
      /timestamps/,
    );
    expect(() =>
      decodeTransaction({ ...transaction, revision: Number.MAX_SAFE_INTEGER + 1 }),
    ).toThrow(/revision/);
    expect(() => decodeBudget(undefined as unknown as StoredBudget)).toThrow(/record is invalid/);
    expect(() => decodeBudget({ ...budget, categoryId: '' })).toThrow(/fields/);
    expect(() => decodeBudget({ ...budget, amountMinor: '-1' })).toThrow(/amount/);
  });
});
