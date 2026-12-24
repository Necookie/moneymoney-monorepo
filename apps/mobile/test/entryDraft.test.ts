import { describe, expect, it } from 'vitest';
import {
  draftChanged,
  draftFields,
  draftProblem,
  newDraft,
  withAccount,
  withType,
  type EntryDraft,
} from '../src/lib/entryDraft';

const lunch: EntryDraft = {
  ...newDraft('expense', '2026-12-22'),
  amount: '245.5',
  accountId: 'gcash',
  categoryId: 'food',
  description: ' Lunch ',
  tags: ['ai'],
};

describe('draftProblem', () => {
  it('asks for an amount first, then an account', () => {
    expect(draftProblem(newDraft('expense', '2026-12-22'))).toBe('Enter an amount.');
    expect(draftProblem({ ...lunch, amount: '0.00' })).toBe('Enter an amount.');
    expect(draftProblem({ ...lunch, accountId: null })).toBe('Choose an account.');
    expect(draftProblem(lunch)).toBeNull();
  });

  it('needs two different accounts for a transfer', () => {
    const transfer = withType(lunch, 'transfer');
    expect(draftProblem(transfer)).toBe('Choose where the money goes.');
    expect(draftProblem({ ...transfer, counterAccountId: 'gcash' })).toBe(
      'Choose two different accounts.',
    );
    expect(draftProblem({ ...transfer, counterAccountId: 'bank' })).toBeNull();
  });
});

describe('draftFields', () => {
  it('saves exact centavos, trimmed text and the original tags', () => {
    expect(draftFields(lunch)).toEqual({
      type: 'expense',
      amount: 24_550,
      accountId: 'gcash',
      counterAccountId: null,
      categoryId: 'food',
      occurredOn: '2026-12-22',
      description: 'Lunch',
      notes: null,
      tags: ['ai'],
    });
  });

  it('drops what a kind of entry does not use', () => {
    const fields = draftFields({ ...lunch, type: 'transfer', counterAccountId: 'bank' });
    expect(fields.categoryId).toBeNull();
    expect(fields.counterAccountId).toBe('bank');
    expect(draftFields({ ...lunch, counterAccountId: 'bank' }).counterAccountId).toBeNull();
  });
});

describe('withType', () => {
  it('keeps the category only while it still fits', () => {
    expect(withType(lunch, 'refund').categoryId).toBe('food');
    expect(withType(lunch, 'income').categoryId).toBeNull();
    expect(withType(lunch, 'transfer').categoryId).toBeNull();
  });
});

describe('withAccount', () => {
  it('swaps the sides when the other account is picked', () => {
    const transfer = { ...withType(lunch, 'transfer'), counterAccountId: 'bank' };
    const swapped = withAccount(transfer, 'accountId', 'bank');
    expect([swapped.accountId, swapped.counterAccountId]).toEqual(['bank', 'gcash']);
  });
});

describe('draftChanged', () => {
  it('ignores spacing and how the amount is written', () => {
    expect(draftChanged({ ...lunch, amount: '245.50', description: 'Lunch' }, lunch)).toBe(false);
    expect(draftChanged({ ...lunch, amount: '245.51' }, lunch)).toBe(true);
    expect(draftChanged({ ...lunch, notes: 'Receipt in wallet' }, lunch)).toBe(true);
  });
});
