/**
 * Money Money design tokens: black, white, one accent. The web app reads them through
 * `tokens.css`; mobile keeps a copy in `apps/mobile/src/lib/theme.ts`.
 *
 * - Black carries text, the balance card and anything selected; every background is white.
 * - Chartreuse is the one accent: the Add button, the main button of a screen and card art.
 * - Red is only for the final delete button and for money that is overdue, over budget or below
 *   zero. Income is told apart by its "+" and heavier weight, not by colour.
 */

export const colors = {
  canvas: '#FFFFFF',
  card: '#FFFFFF',
  ink: '#000000',
  inkSoft: '#000000',
  surfaceDark: '#000000',
  /** Labels and details (7:1 on white). */
  muted: '#595959',
  /** Outlines and placeholders; not for text that must be read. */
  subtle: '#949494',
  /** Secondary text on black. */
  onDark: '#D9D9D9',
  border: '#D9D9D9',
  borderStrong: '#949494',
  /** Panels, round icon holders, secondary buttons. */
  soft: '#F2F2F2',
  hover: '#F2F2F2',
  accent: '#E4F222',
  accentInk: '#000000',
  accentHover: '#D6E40F',
  positive: '#000000',
  positiveSoft: '#F2F2F2',
  negative: '#B42318',
  negativeSoft: '#F2F2F2',
  warning: '#000000',
  warningSoft: '#F2F2F2',
  info: '#000000',
  infoSoft: '#F2F2F2',
  /** Projection lines and areas: visually distinct from actual history. */
  projection: '#595959',
  projectionSoft: 'rgba(0,0,0,0.05)',
} as const;

/** 4px spacing scale. */
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const radii = { button: 999, input: 14, card: 16, cardLarge: 24, pill: 999 } as const;

export const typography = {
  fontFamily: { sans: 'Geist', mono: 'IBM Plex Mono' },
  /** [fontSize, lineHeight] in px. */
  size: {
    xs: [12, 16],
    sm: [13, 18],
    base: [14, 20],
    lg: [16, 22],
    xl: [18, 24],
    '2xl': [22, 28],
    '3xl': [28, 36],
    display: [36, 44],
  },
  weight: { regular: '400', medium: '500', semibold: '600' },
  /** Tabular figures for every money value. */
  numeric: 'tabular-nums',
} as const;

export const shadows = {
  none: 'none',
  /** Hairline elevation for popovers/menus only; cards use borders. */
  popover: '0 8px 24px rgba(0,0,0,0.14)',
} as const;

export const motion = {
  fast: 120,
  base: 180,
  slow: 260,
  easing: 'cubic-bezier(0.2, 0, 0, 1)',
} as const;

export const tokens = {
  colors,
  spacing,
  radii,
  typography,
  shadows,
  motion,
} as const;
export type Tokens = typeof tokens;
