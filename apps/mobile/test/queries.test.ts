import type { Category } from '@mm/api-client';
import type { SQLiteDatabase } from 'expo-sqlite';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { beforeAll, describe, expect, it, vi } from 'vitest';

/** expo-sqlite's calls on Node's own SQLite, so the app's real schema and SQL run here. */
vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => {
    const db = new DatabaseSync(':memory:');
    return {
      execAsync: async (sql: string) => db.exec(sql),
      getFirstAsync: async (sql: string, ...p: SQLInputValue[]) =>
        db.prepare(sql).get(...p) ?? null,
      getAllAsync: async (sql: string, ...p: SQLInputValue[]) => db.prepare(sql).all(...p),
      runAsync: async (sql: string, ...p: SQLInputValue[]) => db.prepare(sql).run(...p),
      withTransactionAsync: async (fn: () => Promise<void>) => fn(),
    };
  },
}));

const { getDatabase } = await import('../src/lib/db/database');
const { queryTransactions } = await import('../src/lib/db/queries');

let db: SQLiteDatabase;

async function entry(id: string, over: Record<string, string | null> = {}) {
  const row: Record<string, string | number | null> = {
    id,
    type: 'expense',
    amount: 100,
    account_id: 'cash',
    counter_account_id: null,
    category_id: null,
    occurred_on: '2026-12-10',
    description: id,
    created_at: '2026-12-10T00:00:00Z',
    updated_at: '2026-12-10T00:00:00Z',
    deleted_at: null,
    sync_state: 'synced',
    ...over,
  };
  const keys = Object.keys(row);
  await db.runAsync(
    `INSERT INTO transactions (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
    ...Object.values(row),
  );
}

const ids = async (filter: Parameters<typeof queryTransactions>[1]) =>
  (await queryTransactions(db, filter)).map((t) => t.id);

beforeAll(async () => {
  db = await getDatabase();
  const food = { id: 'food', name: 'Food & 100%', kind: 'expense' } as Category;
  await db.runAsync(
    'INSERT INTO categories (id, name, kind, archived, json) VALUES (?, ?, ?, 0, ?)',
    food.id,
    food.name,
    food.kind,
    JSON.stringify(food),
  );
  await entry('lunch', { category_id: 'food' });
  await entry('old lunch', { category_id: 'food', occurred_on: '2026-11-30' });
  await entry('misc', { occurred_on: '2026-12-31' });
  await entry('move', { type: 'transfer', counter_account_id: 'bank' });
  await entry('gone', { deleted_at: '2026-12-11T00:00:00Z' });
});

describe('local transaction list', () => {
  it('hides deleted entries and puts the newest first', async () => {
    const all = await ids({});
    expect(all).not.toContain('gone');
    expect(all[0]).toBe('misc');
    expect(all.at(-1)).toBe('old lunch');
  });

  it('narrows to a category in one month', async () => {
    expect(await ids({ categoryId: 'food' })).toEqual(['lunch', 'old lunch']);
    expect(await ids({ categoryId: 'food', month: '2026-12-01' })).toEqual(['lunch']);
  });

  it('finds spending without a category', async () => {
    expect(await ids({ categoryId: 'none', types: ['expense', 'refund'] })).toEqual(['misc']);
  });

  it('finds transfers from either account', async () => {
    expect(await ids({ accountId: 'bank' })).toEqual(['move']);
    expect(await ids({ accountId: 'cash', types: ['transfer'] })).toEqual(['move']);
  });

  it('searches category names and takes % literally', async () => {
    expect(await ids({ q: '100%' })).toEqual(['lunch', 'old lunch']);
    expect(await ids({ q: '%misc' })).toEqual([]);
  });
});
