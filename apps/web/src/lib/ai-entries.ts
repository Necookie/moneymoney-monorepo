import { dateInTimeZone } from '@mm/finance-engine';
import type { Transaction } from '@mm/api-client';

/** Tag that marks an entry as added by an AI assistant (same rule as the mobile app). */
export const AI_TAG = 'ai';

export function isAiEntry(tx: Pick<Transaction, 'tags'>): boolean {
  return tx.tags.includes(AI_TAG);
}

/** AI entries recorded on `date` (the day they were added, not the day they are dated). */
export function countAiAddedOn(
  entries: readonly Pick<Transaction, 'tags' | 'createdAt'>[],
  date: string,
  timeZone: string,
): number {
  return entries.filter(
    (tx) => isAiEntry(tx) && dateInTimeZone(new Date(tx.createdAt), timeZone) === date,
  ).length;
}
