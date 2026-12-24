import { dateInTimeZone, formatDate, formatMoney } from '@mm/finance-engine';
import type { LocalTransaction } from './sync/types';

/** "Added today, 9:12 AM", or "Added Dec 19, 9:12 AM". */
export function addedText(createdAt: string, today: string, timeZone: string): string {
  const at = new Date(createdAt);
  const date = dateInTimeZone(at, timeZone);
  const time = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  })
    .format(at)
    // Some engines put a narrow no-break space before AM/PM.
    .replace(/\s/g, ' ');
  return `Added ${date === today ? 'today' : formatDate(date, false)}, ${time}`;
}

/** What deleting an entry does to the balances, in one sentence. */
export function deleteEffect(
  tx: Pick<LocalTransaction, 'type' | 'amount'>,
  account: string,
  counterAccount: string,
): string {
  const amount = formatMoney(Math.abs(tx.amount));
  const goesBack = `${amount} goes back to your ${account} balance.`;
  const comesOut = `${amount} comes out of your ${account} balance.`;
  switch (tx.type) {
    case 'expense':
      return goesBack;
    case 'income':
    case 'refund':
      return comesOut;
    case 'transfer':
      return `${amount} moves back from ${counterAccount} to ${account}.`;
    case 'adjustment':
      return tx.amount < 0 ? goesBack : comesOut;
  }
}
