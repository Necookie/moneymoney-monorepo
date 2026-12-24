import { describe, expect, it } from 'vitest';
import {
  frequentCategories,
  monthCategories,
  monthElapsedPercent,
  monthFlow,
  spendingByMonth,
} from '../src/lib/ledger';
import type { LocalTransaction } from '../src/lib/sync/types';

let n = 0;
function entry(
  type: LocalTransaction['type'],
  amount: number,
  occurredOn: string,
  categoryId: string | null = null,
) {
  return {
    id: `t${n++}`,
    type,
    amount,
    occurredOn,
    categoryId,
    accountId: 'cash',
    counterAccountId: type === 'transfer' ? 'bank' : null,
  };
}

const entries = [
  entry('income', 1_400_000, '2026-12-15', 'salary'),
  entry('expense', 524_000, '2026-12-01', 'food'),
  entry('expense', 135_000, '2026-12-31', 'shopping'),
  entry('refund', 35_000, '2026-12-31', 'shopping'),
  entry('transfer', 900_000, '2026-12-10'),
  entry('expense', 200_000, '2026-11-30', 'food'),
];

describe('monthFlow', () => {
  it('nets refunds out of spending; transfers never count', () => {
    expect(monthFlow(entries, '2026-12-22')).toEqual({
      income: 1_400_000,
      spent: 624_000,
      net: 776_000,
    });
    expect(monthFlow(entries, '2026-11-02').net).toBe(-200_000);
  });
});

describe('spendingByMonth', () => {
  it('lists months oldest first and crosses the year', () => {
    expect(spendingByMonth(entries, '2027-01-31', 3)).toEqual([
      { month: '2026-11-01', total: 200_000 },
      { month: '2026-12-01', total: 624_000 },
      { month: '2027-01-01', total: 0 },
    ]);
  });
});

describe('monthCategories', () => {
  it('sorts by amount after refunds', () => {
    const list = monthCategories(entries, '2026-12-22');
    expect(list.map((c) => [c.categoryId, c.amount, c.percent])).toEqual([
      ['food', 524_000, 84],
      ['shopping', 100_000, 16],
    ]);
    expect(list[0]!.share).toBe(1);
  });

  it('keeps a category with more refunds than purchases out of the shares', () => {
    const list = monthCategories(
      [entry('expense', 1_000, '2026-12-01', 'food'), entry('refund', 500, '2026-12-02', 'bills')],
      '2026-12-02',
    );
    expect(list).toEqual([
      { categoryId: 'food', amount: 1_000, percent: 100, share: 1 },
      { categoryId: 'bills', amount: -500, percent: 0, share: 0 },
    ]);
  });
});

describe('monthElapsedPercent', () => {
  it('counts the day itself', () => {
    expect(monthElapsedPercent('2026-12-22')).toBe(71);
    expect(monthElapsedPercent('2026-12-31')).toBe(100);
  });
});

describe('frequentCategories', () => {
  it('ranks by use within the window', () => {
    const list = [
      entry('expense', 1, '2026-12-01', 'food'),
      entry('expense', 1, '2026-12-02', 'transport'),
      entry('expense', 1, '2026-12-03', 'transport'),
      entry('expense', 1, '2026-01-01', 'bills'),
      entry('income', 1, '2026-12-03', 'salary'),
    ];
    expect(frequentCategories(list, 'expense', '2026-09-01')).toEqual(['transport', 'food']);
  });
});
