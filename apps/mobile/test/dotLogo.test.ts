import { describe, expect, it } from 'vitest';
import { dotLogo } from '../src/lib/dotLogo';

function draw(kind: 'word' | 'mark'): string[] {
  const logo = dotLogo(kind);
  const lit = new Set([...logo.letters, logo.period].map(([x, y]) => `${x}:${y}`));
  return Array.from({ length: logo.rows }, (_, y) =>
    Array.from({ length: logo.columns }, (_, x) => (lit.has(`${x}:${y}`) ? '#' : '.')).join(''),
  );
}

describe('dot-matrix logo', () => {
  it('spells "mm." as the wordmark', () => {
    expect(draw('word')).toEqual([
      '####..####...',
      '#.#.#.#.#.#..',
      '#.#.#.#.#.#..',
      '#.#.#.#.#.#..',
      '#.#.#.#.#.#.#',
    ]);
  });

  it('spells "m." as the mark', () => {
    expect(draw('mark')).toEqual(['####...', '#.#.#..', '#.#.#..', '#.#.#..', '#.#.#.#']);
  });
});
