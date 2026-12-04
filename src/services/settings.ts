import { db } from '../data/db';
import type { Settings } from '../domain/models';
import { currencyDefinition } from '../domain/money';

export async function saveInitialCurrency(currency: string, locale: string): Promise<Settings> {
  currencyDefinition(currency);
  const now = new Date().toISOString();
  return db.transaction('rw', db.settings, db.transactions, db.budgets, async () => {
    const existing = await db.settings.get('primary');
    if (existing) return existing;
    if ((await db.transactions.count()) > 0 || (await db.budgets.count()) > 0) {
      throw new Error('Currency cannot be set while financial records exist.');
    }
    const settings: Settings = { id: 'primary', currency, locale, createdAt: now, updatedAt: now };
    await db.settings.add(settings);
    return settings;
  });
}

export async function updateCurrency(currency: string): Promise<Settings> {
  currencyDefinition(currency);
  return db.transaction('rw', db.settings, db.transactions, db.budgets, async () => {
    const settings = await db.settings.get('primary');
    if (!settings) throw new Error('Complete currency setup before changing settings.');
    if (settings.currency === currency) return settings;
    if ((await db.transactions.count()) || (await db.budgets.count())) {
      throw new Error(
        'Currency is locked after a transaction or budget is saved. No conversion was made.',
      );
    }
    const updated = { ...settings, currency, updatedAt: new Date().toISOString() };
    await db.settings.put(updated);
    return updated;
  });
}
