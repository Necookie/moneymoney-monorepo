import type { ScheduledEvent } from '@mm/api-client';
import { describe, expect, it } from 'vitest';
import {
  draftFromEvent,
  newPlannedDraft,
  plannedBody,
  withDirection,
  withKind,
} from '../src/lib/plannedItem';

const rent = {
  id: 'e1',
  name: 'Rent',
  direction: 'outflow',
  kind: 'bill',
  amount: 1_800_000,
  amountMin: 1_700_000,
  amountMax: 1_900_000,
  confidence: 'confirmed',
  accountId: 'a1',
  categoryId: 'c1',
  startDate: '2026-01-31',
  installments: null,
  recurrence: {
    frequency: 'monthly',
    interval: 2,
    dayOfMonth: 31,
    secondDayOfMonth: null,
    monthEndRule: 'last_day',
    endDate: null,
    count: 12,
  },
} as ScheduledEvent;

describe('planned item form', () => {
  it('changes nothing when an item is saved untouched', () => {
    const body = plannedBody(draftFromEvent(rent), rent);
    expect(body.recurrence).toEqual(rent.recurrence);
    expect(body).toMatchObject({ name: 'Rent', amount: 1_800_000, startDate: '2026-01-31' });
    expect(body).not.toHaveProperty('amountMin');
  });

  it('drops an amount range the new amount no longer fits', () => {
    const body = plannedBody({ ...draftFromEvent(rent), amount: '20000' }, rent);
    expect(body).toMatchObject({ amount: 2_000_000, amountMin: null, amountMax: null });
  });

  it('starts a fresh schedule when it repeats differently or moves', () => {
    const weekly = plannedBody({ ...draftFromEvent(rent), frequency: 'weekly' }, rent);
    expect(weekly.recurrence).toMatchObject({ interval: 1, dayOfMonth: null, count: null });
    const moved = plannedBody({ ...draftFromEvent(rent), startDate: '2026-02-05' }, rent);
    expect(moved.recurrence).toMatchObject({
      interval: 2,
      dayOfMonth: null,
      monthEndRule: 'clamp',
    });
  });

  it('lets an end date replace a number of payments', () => {
    const body = plannedBody(
      { ...draftFromEvent(rent), hasEnd: true, endDate: '2026-12-31' },
      rent,
    );
    expect(body.recurrence).toMatchObject({ endDate: '2026-12-31', count: null });
  });

  it('pays salary on the 15th and the last day by default', () => {
    const draft = withDirection(newPlannedDraft('2026-12-28'), 'inflow');
    const body = plannedBody({ ...draft, name: 'Salary', amount: '30000' });
    expect(body.recurrence).toMatchObject({
      frequency: 'semimonthly',
      dayOfMonth: 15,
      secondDayOfMonth: 30,
      monthEndRule: 'last_day',
    });
  });

  it('explains what is wrong', () => {
    const d = { ...newPlannedDraft('2026-12-28'), name: 'Phone', amount: '100' };
    expect(() => plannedBody({ ...d, name: '' })).toThrow('name');
    expect(() => plannedBody({ ...d, amount: '0' })).toThrow('greater than zero');
    expect(() => plannedBody({ ...withKind(d, 'purchase'), installments: '1' })).toThrow(
      'between 2',
    );
    expect(() => plannedBody({ ...d, hasEnd: true, endDate: '2026-01-01' })).toThrow('before');
    expect(() => plannedBody({ ...d, frequency: 'semimonthly', day2: '15' })).toThrow('different');
  });
});
