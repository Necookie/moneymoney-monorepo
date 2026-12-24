import type { TransactionType } from '@mm/types';
import { MoneyError, parseMoney } from '@mm/finance-engine';
import { centavosToInput } from './amountInput';
import type { LocalTransaction, TransactionFields } from './sync/types';

/** An entry while it is being typed. `amount` is the keypad string, never a float. */
export interface EntryDraft {
  type: TransactionType;
  amount: string;
  accountId: string | null;
  counterAccountId: string | null;
  categoryId: string | null;
  date: string;
  description: string;
  notes: string;
  /** Not editable here, but kept so saving doesn't wipe tags set elsewhere. */
  tags: string[];
}

export function newDraft(type: TransactionType, date: string): EntryDraft {
  return {
    type,
    amount: '',
    accountId: null,
    counterAccountId: null,
    categoryId: null,
    date,
    description: '',
    notes: '',
    tags: [],
  };
}

export function draftFrom(tx: LocalTransaction): EntryDraft {
  return {
    type: tx.type,
    amount: centavosToInput(tx.amount),
    accountId: tx.accountId,
    counterAccountId: tx.counterAccountId,
    categoryId: tx.categoryId,
    date: tx.occurredOn,
    description: tx.description,
    notes: tx.notes ?? '',
    tags: tx.tags,
  };
}

/** Typed amount in centavos; 0 while it is empty or incomplete. */
export function draftAmount(draft: Pick<EntryDraft, 'amount'>): number {
  if (!draft.amount) return 0;
  try {
    return parseMoney(draft.amount);
  } catch (err) {
    if (err instanceof MoneyError) return 0;
    throw err;
  }
}

/** Categories offered for a kind of entry (refunds reuse the expense ones). */
export function categoryKindOf(type: TransactionType): 'income' | 'expense' {
  return type === 'income' ? 'income' : 'expense';
}

/** Switch the kind of entry. The category survives only if it still fits. */
export function withType(draft: EntryDraft, type: TransactionType): EntryDraft {
  const keepsCategory =
    type !== 'transfer' &&
    draft.type !== 'transfer' &&
    categoryKindOf(type) === categoryKindOf(draft.type);
  return { ...draft, type, categoryId: keepsCategory ? draft.categoryId : null };
}

/** Pick one side of a transfer; choosing the other side's account swaps the two. */
export function withAccount(
  draft: EntryDraft,
  side: 'accountId' | 'counterAccountId',
  id: string,
): EntryDraft {
  const other = side === 'accountId' ? 'counterAccountId' : 'accountId';
  if (draft.type === 'transfer' && draft[other] === id) {
    return { ...draft, [side]: id, [other]: draft[side] };
  }
  return { ...draft, [side]: id };
}

/** What still stops the entry from being saved, in words; null when it is ready. */
export function draftProblem(draft: EntryDraft): string | null {
  if (draftAmount(draft) <= 0) return 'Enter an amount.';
  if (!draft.accountId) return 'Choose an account.';
  if (draft.type === 'transfer') {
    if (!draft.counterAccountId) return 'Choose where the money goes.';
    if (draft.counterAccountId === draft.accountId) return 'Choose two different accounts.';
  }
  return null;
}

/** Fields to save. Only call when `draftProblem` is null. */
export function draftFields(draft: EntryDraft): TransactionFields {
  if (!draft.accountId) throw new Error('Choose an account.');
  const transfer = draft.type === 'transfer';
  return {
    type: draft.type,
    amount: draftAmount(draft),
    accountId: draft.accountId,
    counterAccountId: transfer ? draft.counterAccountId : null,
    categoryId: transfer ? null : draft.categoryId,
    occurredOn: draft.date,
    description: draft.description.trim(),
    notes: draft.notes.trim() || null,
    tags: draft.tags,
  };
}

/** True when saving `draft` would change anything about `original`. */
export function draftChanged(draft: EntryDraft, original: EntryDraft): boolean {
  const key = (d: EntryDraft) =>
    JSON.stringify([
      d.type,
      draftAmount(d),
      d.accountId,
      d.type === 'transfer' ? d.counterAccountId : null,
      d.type === 'transfer' ? null : d.categoryId,
      d.date,
      d.description.trim(),
      d.notes.trim(),
    ]);
  return key(draft) !== key(original);
}
