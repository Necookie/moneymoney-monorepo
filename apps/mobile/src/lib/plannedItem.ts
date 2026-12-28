import type { CreateScheduledEvent, ScheduledEvent } from '@mm/api-client';
import { toDecimalString } from '@mm/finance-engine';
import type { Confidence, EventKind, RecurrenceFrequency } from '@mm/types';
import { tryParseMoney } from './format';

/** What the "Plan item" form holds while it is being filled in. */
export interface PlannedDraft {
  direction: 'inflow' | 'outflow';
  kind: EventKind;
  name: string;
  amount: string;
  confidence: Confidence;
  startDate: string;
  frequency: RecurrenceFrequency;
  /** The two paydays of a twice-a-month item. */
  day1: string;
  day2: string;
  hasEnd: boolean;
  endDate: string;
  accountId: string | null;
  categoryId: string | null;
  installments: string;
}

export function newPlannedDraft(today: string): PlannedDraft {
  return {
    direction: 'outflow',
    kind: 'bill',
    name: '',
    amount: '',
    confidence: 'confirmed',
    startDate: today,
    frequency: 'monthly',
    day1: '15',
    day2: '30',
    hasEnd: false,
    endDate: today,
    accountId: null,
    categoryId: null,
    installments: '',
  };
}

export function draftFromEvent(e: ScheduledEvent): PlannedDraft {
  const r = e.recurrence;
  return {
    direction: e.direction,
    kind: e.kind,
    name: e.name,
    amount: toDecimalString(e.amount),
    confidence: e.confidence,
    startDate: e.startDate,
    frequency: r.frequency,
    day1: String(r.dayOfMonth ?? 15),
    day2: String(r.secondDayOfMonth ?? 30),
    hasEnd: !!r.endDate,
    endDate: r.endDate ?? e.startDate,
    accountId: e.accountId,
    categoryId: e.categoryId,
    installments: e.installments ? String(e.installments) : '',
  };
}

/** Choosing money in or out starts over with the usual kind and schedule. */
export function withDirection(d: PlannedDraft, direction: PlannedDraft['direction']): PlannedDraft {
  if (direction === d.direction) return d;
  return {
    ...d,
    direction,
    categoryId: null,
    installments: '',
    ...(direction === 'inflow'
      ? { kind: 'salary', frequency: 'semimonthly' }
      : { kind: 'bill', confidence: 'confirmed' }),
  };
}

/** Picks the schedule that kind of item usually has. */
export function withKind(d: PlannedDraft, kind: EventKind): PlannedDraft {
  const next = { ...d, kind, installments: kind === 'purchase' ? d.installments : '' };
  if (kind === 'salary') next.frequency = 'semimonthly';
  if (kind === 'contract') {
    next.frequency = 'monthly';
    next.hasEnd = true;
  }
  if (kind === 'purchase') next.frequency = 'none';
  return next;
}

function dayNumber(input: string): number | null {
  const n = Number(input);
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : null;
}

/**
 * The checked item, ready for the API. Throws an error the form can show.
 *
 * With `original` (editing), details this form doesn't show are kept: how often a schedule skips,
 * a number of payments, the range of a varying amount.
 */
export function plannedBody(d: PlannedDraft, original?: ScheduledEvent): CreateScheduledEvent {
  const name = d.name.trim();
  if (!name) throw new Error('Give it a name.');
  const amount = tryParseMoney(d.amount);
  if (!amount || amount <= 0) throw new Error('Enter an amount greater than zero.');
  const repeats = d.frequency !== 'none';
  const twice = d.frequency === 'semimonthly';
  const days = [dayNumber(d.day1), dayNumber(d.day2)] as const;
  if (twice && (!days[0] || !days[1] || days[0] === days[1])) {
    throw new Error('Choose two different paydays (1–31).');
  }
  if (d.hasEnd && repeats && d.endDate < d.startDate) {
    throw new Error('The end date is before the start date.');
  }
  const installments = d.installments.trim() ? Number(d.installments) : null;
  if (
    installments !== null &&
    (!Number.isInteger(installments) || installments < 2 || installments > 120)
  ) {
    throw new Error('Installments must be between 2 and 120.');
  }

  const old = original?.recurrence;
  const kept = old && old.frequency === d.frequency ? old : null;
  const first = twice ? Math.min(days[0]!, days[1]!) : null;
  const second = twice ? Math.max(days[0]!, days[1]!) : null;
  const sameDays =
    kept &&
    (twice
      ? kept.dayOfMonth === first && kept.secondDayOfMonth === second
      : original?.startDate === d.startDate);
  const endDate = d.hasEnd && repeats ? d.endDate : null;

  const inRange =
    !original ||
    ((original.amountMin === null || original.amountMin <= amount) &&
      (original.amountMax === null || original.amountMax >= amount));

  return {
    name,
    direction: d.direction,
    kind: d.kind,
    amount,
    ...(inRange ? {} : { amountMin: null, amountMax: null }),
    confidence: d.direction === 'inflow' ? d.confidence : 'confirmed',
    accountId: d.accountId,
    categoryId: d.categoryId,
    startDate: d.startDate,
    installments,
    recurrence: {
      frequency: d.frequency,
      interval: kept?.interval ?? 1,
      dayOfMonth: twice ? first : sameDays ? kept.dayOfMonth : null,
      secondDayOfMonth: second,
      // "30" means "end of month" for paydays (Feb → 28/29).
      monthEndRule: sameDays ? kept.monthEndRule : twice && second! >= 30 ? 'last_day' : 'clamp',
      endDate,
      count: endDate ? null : (kept?.count ?? null),
    },
  };
}
