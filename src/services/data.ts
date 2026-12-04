import { db } from '../data/db';
import { encodeBudget, encodeTransaction } from '../data/records';

export const EXPORT_SCHEMA_VERSION = 1;
const RESET_CHANNEL = 'budget-tracker-data-reset';
const RESET_STORAGE_KEY = 'budget-tracker-reset-signal';

export async function buildExportJson(): Promise<string> {
  const [settings, categories, transactions, budgets] = await db.transaction(
    'r',
    db.settings,
    db.categories,
    db.transactions,
    db.budgets,
    () =>
      Promise.all([
        db.settings.toArray(),
        db.categories.orderBy('sortOrder').toArray(),
        db.transactions.toArray(),
        db.budgets.toArray(),
      ]),
  );
  return JSON.stringify(
    {
      schemaVersion: EXPORT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      settings,
      categories,
      transactions: transactions.map(encodeTransaction),
      budgets: budgets.map(encodeBudget),
    },
    null,
    2,
  );
}

export async function downloadJsonExport(): Promise<void> {
  const json = await buildExportJson();
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `budget-tracker-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.hidden = true;
  document.body.append(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** Erases every store atomically; an IndexedDB abort leaves the previous data intact. */
export async function eraseAllLocalData(): Promise<void> {
  await db.transaction('rw', db.settings, db.categories, db.transactions, db.budgets, async () => {
    await Promise.all([
      db.settings.clear(),
      db.categories.clear(),
      db.transactions.clear(),
      db.budgets.clear(),
    ]);
  });
  announceDataReset();
}

function announceDataReset(): void {
  try {
    if ('BroadcastChannel' in globalThis) {
      const channel = new BroadcastChannel(RESET_CHANNEL);
      channel.postMessage({ type: 'reset' });
      channel.close();
    }
  } catch {
    /* The storage-event fallback below is best effort. */
  }
  try {
    localStorage.setItem(RESET_STORAGE_KEY, String(Date.now()));
  } catch {
    /* BroadcastChannel remains the primary cross-tab mechanism. */
  }
}

/** Listen only for a data-free reset signal; no financial records are shared. */
export function onDataReset(callback: () => void): () => void {
  let channel: BroadcastChannel | undefined;
  try {
    if ('BroadcastChannel' in globalThis) {
      channel = new BroadcastChannel(RESET_CHANNEL);
      channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
        if (event.data?.type === 'reset') callback();
      };
    }
  } catch {
    channel?.close();
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === RESET_STORAGE_KEY && event.newValue) callback();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    channel?.close();
    window.removeEventListener('storage', onStorage);
  };
}
