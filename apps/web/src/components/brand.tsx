/** The letter "m" on a 5×5 dot grid. The same geometry as apps/mobile/src/lib/dotLogo.ts. */
const M_ROWS = ['11110', '10101', '10101', '10101', '10101'];
/** Four dots of letter width plus one empty column. */
const LETTER_STEP = 6;
const CELL = 10;

/**
 * Dot-matrix "mm." wordmark, or the "m." mark for square places. Colour follows the text; keep it
 * at 15px or taller, because smaller than that the dots run together.
 */
export function Logo({
  kind = 'word',
  height = 20,
  accent,
  className,
}: {
  kind?: 'word' | 'mark';
  height?: number;
  /** Chartreuse full stop, for use on black. */
  accent?: boolean;
  className?: string;
}) {
  const letters = kind === 'word' ? 2 : 1;
  const columns = letters * LETTER_STEP + 1;
  const rows = M_ROWS.length;
  const at = (n: number) => n * CELL + CELL / 2;
  return (
    <svg
      role="img"
      aria-label="Money Money"
      width={(height * columns) / rows}
      height={height}
      viewBox={`0 0 ${columns * CELL} ${rows * CELL}`}
      fill="currentColor"
      className={className}
    >
      {Array.from({ length: letters }, (_, letter) =>
        M_ROWS.flatMap((row, y) =>
          [...row].map((dot, x) =>
            dot === '1' ? (
              <circle
                key={`${letter}:${x}:${y}`}
                cx={at(x + letter * LETTER_STEP)}
                cy={at(y)}
                r={4.2}
              />
            ) : null,
          ),
        ),
      )}
      <circle
        cx={at(columns - 1)}
        cy={at(rows - 1)}
        r={4.2}
        className={accent ? 'fill-accent' : undefined}
      />
    </svg>
  );
}

export const TAGLINE = 'Know your money before you spend it.';
