import {
  addMonthsClamped,
  cashFlow,
  diffDays,
  endOfMonth,
  spendingByCategory,
  startOfMonth,
} from '@mm/finance-engine';
import type { LocalTransaction } from './sync/types';

/**
 * Figures worked out on the phone from the local transactions, so they include changes that
 * haven't synced and work offline. All rules (transfers never count, refunds reduce spending)
 * come from the finance engine.
 */

type Entry = Pick<
  LocalTransaction,
  'id' | 'type' | 'amount' | 'accountId' | 'counterAccountId' | 'categoryId' | 'occurredOn'
>;

/** Money in, money out (after refunds) and the difference in the month of `date`. */
export function monthFlow(
  entries: readonly Entry[],
  date: string,
): { income: number; spent: number; net: number } {
  const flow = cashFlow(entries, startOfMonth(date), endOfMonth(date));
  return { income: flow.income, spent: flow.netSpending, net: flow.net };
}

export interface MonthSpending {
  /** First day of the month. */
  month: string;
  total: number;
}

/** Net spending for the last `count` months, oldest first, ending with the month of `date`. */
export function spendingByMonth(
  entries: readonly Entry[],
  date: string,
  count: number,
): MonthSpending[] {
  const current = startOfMonth(date);
  return Array.from({ length: count }, (_, i) => {
    const month = addMonthsClamped(current, i - count + 1, 1);
    return { month, total: cashFlow(entries, month, endOfMonth(month)).netSpending };
  });
}

export interface CategorySpending {
  /** null = no category. */
  categoryId: string | null;
  amount: number;
  /** Whole percent of the month's spending. */
  percent: number;
  /** 0..1 relative to the biggest category, for the bar. */
  share: number;
}

/** Spending per category in the month of `date`, biggest first. */
export function monthCategories(entries: readonly Entry[], date: string): CategorySpending[] {
  const totals = [...spendingByCategory(entries, startOfMonth(date), endOfMonth(date))].filter(
    ([, amount]) => amount !== 0,
  );
  totals.sort((a, b) => b[1] - a[1]);
  // A category can be negative (more refunds than purchases); it takes no part in the shares.
  const spent = totals.reduce((sum, [, amount]) => sum + Math.max(0, amount), 0);
  const biggest = Math.max(0, totals[0]?.[1] ?? 0);
  return totals.map(([categoryId, amount]) => ({
    categoryId,
    amount,
    percent: spent > 0 ? Math.round((Math.max(0, amount) * 100) / spent) : 0,
    share: biggest > 0 ? Math.max(0, amount) / biggest : 0,
  }));
}

/** How far the month of `date` has run, in whole percent (the day itself counts). */
export function monthElapsedPercent(date: string): number {
  const first = startOfMonth(date);
  const days = diffDays(first, endOfMonth(date)) + 1;
  return Math.round(((diffDays(first, date) + 1) * 100) / days);
}

/** Categories used most since `since`, most used first. */
export function frequentCategories(
  entries: readonly Entry[],
  type: LocalTransaction['type'],
  since: string,
): string[] {
  const uses = new Map<string, number>();
  for (const e of entries) {
    if (e.type !== type || !e.categoryId || e.occurredOn < since) continue;
    uses.set(e.categoryId, (uses.get(e.categoryId) ?? 0) + 1);
  }
  return [...uses].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
