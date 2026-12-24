import { describe, expect, it } from 'vitest';
import { splitMoney } from '../src/lib/moneyParts';

describe('splitMoney', () => {
  it('separates the centavos', () => {
    expect(splitMoney(2_987_150)).toEqual({ whole: '₱29,871', cents: '.50' });
    expect(splitMoney(0)).toEqual({ whole: '₱0', cents: '.00' });
  });

  it('keeps the sign with the pesos', () => {
    expect(splitMoney(-5)).toEqual({ whole: '−₱0', cents: '.05' });
    expect(splitMoney(1_661_100, { signed: true })).toEqual({ whole: '+₱16,611', cents: '.00' });
  });
});
