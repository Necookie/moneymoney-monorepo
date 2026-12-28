import type { Account, UpdateAccount } from '@mm/api-client';
import type { AccountType } from '@mm/types';
import { toDecimalString } from '@mm/finance-engine';
import { tryParseMoney } from './format';

/** What the account form holds while it is being filled in. */
export interface AccountDraft {
  name: string;
  type: AccountType;
  /** As typed, never negative for cards: `owed` says which way it goes. */
  opening: string;
  owed: 'owe' | 'credit';
  date: string;
}

export function newAccountDraft(today: string): AccountDraft {
  return { name: '', type: 'bank', opening: '', owed: 'owe', date: today };
}

export function draftFromAccount(a: Account): AccountDraft {
  const card = a.type === 'credit';
  return {
    name: a.name,
    type: a.type,
    opening: toDecimalString(card ? Math.abs(a.openingBalance) : a.openingBalance),
    owed: card && a.openingBalance > 0 ? 'credit' : 'owe',
    date: a.openingDate,
  };
}

/** Checked values ready for the API. Throws an error the form can show. */
export function accountValues(
  d: AccountDraft,
): Required<Pick<UpdateAccount, 'name' | 'openingBalance' | 'openingDate'>> {
  const name = d.name.trim();
  if (!name) throw new Error('Name the account.');
  const value = d.opening.trim() ? tryParseMoney(d.opening) : 0;
  const card = d.type === 'credit';
  if (value === null || (card && value < 0)) {
    throw new Error('Opening balance is not a valid amount.');
  }
  // Card balances are stored signed: owing money is negative. `|| 0` avoids a negative zero.
  const openingBalance = card && d.owed === 'owe' ? -value || 0 : value;
  return { name, openingBalance, openingDate: d.date };
}
