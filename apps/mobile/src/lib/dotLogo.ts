/** The letter "m" on a 5×5 dot grid (rows top to bottom, 1 = lit). */
const M_ROWS = ['11110', '10101', '10101', '10101', '10101'] as const;
/** Four dots of letter width plus one empty column. */
const LETTER_STEP = 6;

export interface DotLogo {
  columns: number;
  rows: number;
  /** Lit dots as [column, row]. */
  letters: [number, number][];
  /** The full stop, coloured on its own. */
  period: [number, number];
}

/** Dot positions for "mm." (word) or "m." (mark). */
export function dotLogo(kind: 'word' | 'mark'): DotLogo {
  const count = kind === 'word' ? 2 : 1;
  const letters: [number, number][] = [];
  for (let letter = 0; letter < count; letter++) {
    M_ROWS.forEach((row, y) => {
      [...row].forEach((dot, x) => {
        if (dot === '1') letters.push([x + letter * LETTER_STEP, y]);
      });
    });
  }
  const periodColumn = count * LETTER_STEP;
  return {
    columns: periodColumn + 1,
    rows: M_ROWS.length,
    letters,
    period: [periodColumn, M_ROWS.length - 1],
  };
}
