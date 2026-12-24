import type { TransactionType } from '@mm/types';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { LocalTransaction } from '../sync/types';
import { rowToTransaction } from './sqliteStorage';

export interface TransactionFilter {
  /** Only these types; all when omitted. */
  types?: readonly TransactionType[];
  /** Entries that touch this account, including transfers into it. */
  accountId?: string;
  q?: string;
  limit?: number;
}

/** Visible (not locally deleted) transactions, newest first, with search, type and account filters. */
export async function queryTransactions(
  db: SQLiteDatabase,
  filter: TransactionFilter = {},
): Promise<LocalTransaction[]> {
  const where = ['t.deleted_at IS NULL'];
  const params: (string | number)[] = [];
  if (filter.types) {
    where.push(`t.type IN (${filter.types.map(() => '?').join(', ')})`);
    params.push(...filter.types);
  }
  if (filter.accountId) {
    where.push('(t.account_id = ? OR t.counter_account_id = ?)');
    params.push(filter.accountId, filter.accountId);
  }
  const q = filter.q?.trim();
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push(
      `(t.description LIKE ? ESCAPE '\\' OR t.notes LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR a.name LIKE ? ESCAPE '\\')`,
    );
    params.push(like, like, like, like);
  }
  params.push(filter.limit ?? 300);
  const rows = await db.getAllAsync<Parameters<typeof rowToTransaction>[0]>(
    `SELECT t.* FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts a ON a.id = t.account_id
     WHERE ${where.join(' AND ')}
     ORDER BY t.occurred_on DESC, t.created_at DESC
     LIMIT ?`,
    ...params,
  );
  return rows.map(rowToTransaction);
}

export async function syncCounts(db: SQLiteDatabase): Promise<{ pending: number; failed: number }> {
  const r = await db.getFirstAsync<{ pending: number; failed: number }>(
    `SELECT
       SUM(CASE WHEN sync_state = 'pending' THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN sync_state = 'failed' THEN 1 ELSE 0 END) AS failed
     FROM transactions`,
  );
  return { pending: r?.pending ?? 0, failed: r?.failed ?? 0 };
}
