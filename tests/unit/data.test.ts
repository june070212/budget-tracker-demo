import { expect, it, vi } from 'vitest';
import { buildExportJson, EXPORT_SCHEMA_VERSION } from '../../src/services/data';

const records = vi.hoisted(() => ({
  settings: [{ id: 'primary', currency: 'USD', locale: 'en-US' }],
  categories: [{ id: 'food', name: 'Food', kind: 'expense', sortOrder: 1 }],
  transactions: [{ id: 'transaction-1', amountMinor: '900719925474099312345', note: 'Groceries' }],
  budgets: [{ id: '2026-03:food', amountMinor: '900719925474099312346' }],
}));

vi.mock('../../src/data/db', () => ({
  db: {
    settings: { toArray: () => Promise.resolve(records.settings) },
    categories: { orderBy: () => ({ toArray: () => Promise.resolve(records.categories) }) },
    transactions: { toArray: () => Promise.resolve(records.transactions) },
    budgets: { toArray: () => Promise.resolve(records.budgets) },
    transaction: (_mode: string, ...args: unknown[]) => {
      const callback = args[args.length - 1];
      if (typeof callback !== 'function') throw new Error('Expected a transaction callback');
      return callback();
    },
  },
}));

it('exports stored records with exact decimal integer strings', async () => {
  const exported = JSON.parse(await buildExportJson());
  expect(exported).toEqual({
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: expect.any(String),
    ...records,
  });
});
