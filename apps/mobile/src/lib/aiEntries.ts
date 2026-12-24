import { dateInTimeZone } from '@mm/finance-engine';
import type { LocalTransaction } from './sync/types';

/**
 * Tag that marks an entry as added by an AI assistant. Whatever creates entries on the user's
 * behalf sets it; tags already sync, so every device shows the label.
 */
export const AI_TAG = 'ai';

export function isAiEntry(tx: Pick<LocalTransaction, 'tags'>): boolean {
  return tx.tags.includes(AI_TAG);
}

/** AI entries recorded on `date` (the day they were added, not the day they are dated). */
export function countAiAddedOn(
  entries: readonly Pick<LocalTransaction, 'tags' | 'createdAt' | 'deletedAt'>[],
  date: string,
  timeZone: string,
): number {
  return entries.filter(
    (tx) =>
      !tx.deletedAt && isAiEntry(tx) && dateInTimeZone(new Date(tx.createdAt), timeZone) === date,
  ).length;
}
