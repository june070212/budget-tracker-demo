import { db, SEEDED_CATEGORIES } from '../data/db';
import { settingsRepository } from '../data/repositories';
import type { Settings } from '../domain/models';

export type InitializationFailure = 'bigint' | 'storage';

let initializationInFlight:
  Promise<{ failure?: InitializationFailure; settings?: Settings }> | undefined;

export function initializeLocalData(): Promise<{
  failure?: InitializationFailure;
  settings?: Settings;
}> {
  if (initializationInFlight) return initializationInFlight;
  initializationInFlight = initializeOnce().finally(() => {
    initializationInFlight = undefined;
  });
  return initializationInFlight;
}

async function initializeOnce(): Promise<{ failure?: InitializationFailure; settings?: Settings }> {
  if (typeof globalThis.BigInt !== 'function') return { failure: 'bigint' };
  if (typeof indexedDB === 'undefined') return { failure: 'storage' };
  try {
    await db.open();
    await db.transaction('rw', db.categories, async () => {
      for (const category of SEEDED_CATEGORIES) {
        if (!(await db.categories.get(category.id))) await db.categories.add(category);
      }
    });
    const settings = await settingsRepository.get();
    return { settings };
  } catch {
    return { failure: 'storage' };
  }
}

export async function requestPersistentStorage(): Promise<'granted' | 'declined' | 'unavailable'> {
  if (!navigator.storage?.persist) return 'unavailable';
  try {
    return (await navigator.storage.persist()) ? 'granted' : 'declined';
  } catch {
    return 'unavailable';
  }
}
