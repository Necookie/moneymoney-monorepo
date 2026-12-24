import { describe, expect, it } from 'vitest';
import { addedText, deleteEffect } from '../src/lib/entryText';

describe('addedText', () => {
  it('uses the local day and time', () => {
    expect(addedText('2026-12-22T01:12:00Z', '2026-12-22', 'Asia/Manila')).toBe(
      'Added today, 9:12 AM',
    );
    expect(addedText('2026-12-19T05:05:00Z', '2026-12-22', 'Asia/Manila')).toBe(
      'Added Dec 19, 1:05 PM',
    );
  });
});

describe('deleteEffect', () => {
  const effect = (type: 'expense' | 'income' | 'transfer' | 'adjustment', amount: number) =>
    deleteEffect({ type, amount }, 'GCash', 'Cash');

  it('says where the money goes', () => {
    expect(effect('expense', 24_500)).toBe('₱245.00 goes back to your GCash balance.');
    expect(effect('income', 24_500)).toBe('₱245.00 comes out of your GCash balance.');
    expect(effect('transfer', 24_500)).toBe('₱245.00 moves back from Cash to GCash.');
    expect(effect('adjustment', -500)).toBe('₱5.00 goes back to your GCash balance.');
  });
});
