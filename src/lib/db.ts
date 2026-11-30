import { openDB, type IDBPDatabase } from 'idb';

/** One IndexedDB database with a store per record type, plus a key/value store. */
export const STORES = ['exercises', 'workouts', 'routines', 'bodyweight', 'kv'] as const;
export type StoreName = (typeof STORES)[number];

let dbp: Promise<IDBPDatabase> | null = null;

export function db() {
  if (!dbp) {
    dbp = openDB('gym-tracker', 1, {
      upgrade(d) {
        for (const s of STORES) {
          if (!d.objectStoreNames.contains(s)) {
            if (s === 'kv') d.createObjectStore(s);
            else d.createObjectStore(s, { keyPath: 'id' });
          }
        }
      },
    });
  }
  return dbp;
}

export async function getAll<T>(store: Exclude<StoreName, 'kv'>): Promise<T[]> {
  return (await db()).getAll(store);
}
export async function put<T>(store: Exclude<StoreName, 'kv'>, value: T) {
  return (await db()).put(store, value);
}
export async function del(store: Exclude<StoreName, 'kv'>, id: string) {
  return (await db()).delete(store, id);
}
export async function kvGet<T>(key: string): Promise<T | undefined> {
  return (await db()).get('kv', key);
}
export async function kvSet(key: string, value: unknown) {
  if (value === undefined) return (await db()).delete('kv', key);
  return (await db()).put('kv', value, key);
}

/** Replace the full contents of all stores (used by backup restore). */
export async function replaceAll(data: Record<StoreName, unknown>) {
  const d = await db();
  const tx = d.transaction([...STORES], 'readwrite');
  for (const s of STORES) {
    const st = tx.objectStore(s);
    await st.clear();
    if (s === 'kv') {
      for (const [k, v] of Object.entries((data.kv as Record<string, unknown>) ?? {})) await st.put(v, k);
    } else {
      for (const v of (data[s] as unknown[]) ?? []) await st.put(v);
    }
  }
  await tx.done;
}

export async function dumpAll(): Promise<Record<StoreName, unknown>> {
  const d = await db();
  const out: Record<string, unknown> = {};
  for (const s of STORES) {
    if (s === 'kv') {
      const keys = await d.getAllKeys('kv');
      const kv: Record<string, unknown> = {};
      for (const k of keys) kv[String(k)] = await d.get('kv', k);
      out.kv = kv;
    } else out[s] = await d.getAll(s);
  }
  return out as Record<StoreName, unknown>;
}
