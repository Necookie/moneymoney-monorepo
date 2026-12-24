import { describe, expect, it } from 'vitest';
import { countAiAddedOn, isAiEntry } from '../src/lib/aiEntries';

describe('AI entries', () => {
  it('are recognised by their tag', () => {
    expect(isAiEntry({ tags: ['lunch', 'ai'] })).toBe(true);
    expect(isAiEntry({ tags: ['aid'] })).toBe(false);
  });

  it('are counted on the local day they were added', () => {
    const entries = [
      // 23:30 UTC on Dec 21 is already Dec 22 in Manila.
      { tags: ['ai'], createdAt: '2026-12-21T23:30:00Z', deletedAt: null },
      { tags: ['ai'], createdAt: '2026-12-22T01:12:00Z', deletedAt: null },
      { tags: ['ai'], createdAt: '2026-12-22T01:12:00Z', deletedAt: '2026-12-22T02:00:00Z' },
      { tags: [], createdAt: '2026-12-22T01:12:00Z', deletedAt: null },
      { tags: ['ai'], createdAt: '2026-12-22T17:00:00Z', deletedAt: null },
    ];
    expect(countAiAddedOn(entries, '2026-12-22', 'Asia/Manila')).toBe(2);
  });
});
