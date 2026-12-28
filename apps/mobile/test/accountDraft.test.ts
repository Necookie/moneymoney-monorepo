import type { Account } from '@mm/api-client';
import { describe, expect, it } from 'vitest';
import { accountValues, draftFromAccount, newAccountDraft } from '../src/lib/accountDraft';

const account = (over: Partial<Account>) =>
  ({
    name: 'Card',
    type: 'credit',
    openingBalance: 0,
    openingDate: '2026-01-01',
    ...over,
  }) as Account;

describe('account form', () => {
  it('stores what is owed on a card as a negative balance', () => {
    const d = { ...newAccountDraft('2026-12-28'), name: ' Visa ', type: 'credit' as const };
    expect(accountValues({ ...d, opening: '1500' })).toEqual({
      name: 'Visa',
      openingBalance: -150_000,
      openingDate: '2026-12-28',
    });
    expect(Object.is(accountValues({ ...d, opening: '' }).openingBalance, 0)).toBe(true);
  });

  it.each([-150_000, 0, 20_000])('keeps the sign of a card opened at %i when edited', (n) => {
    expect(accountValues(draftFromAccount(account({ openingBalance: n }))).openingBalance).toBe(n);
  });

  it('allows an overdrawn bank account but not a negative card amount', () => {
    const d = { ...newAccountDraft('2026-12-28'), name: 'X', opening: '-5' };
    expect(accountValues(d).openingBalance).toBe(-500);
    expect(() => accountValues({ ...d, type: 'credit' })).toThrow('valid amount');
    expect(() => accountValues({ ...d, name: ' ' })).toThrow('Name the account');
  });
});
