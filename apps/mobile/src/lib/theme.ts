/**
 * Mobile palette: black, white, one accent. Mirrored in `tailwind.config.js` (keep in sync).
 *
 * - Black carries text, the balance card and anything selected; every background is white.
 * - Chartreuse is the one accent: the Add button, the main button of a screen and card art.
 * - Red is only for the final delete button and for money that is overdue, over budget or
 *   rejected. Income is told apart by its "+" and heavier weight, not by colour.
 *
 * The web app still uses `@mm/design-tokens`, so this palette lives here until web moves too.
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

/** Three weights only: 400 for reading, 500 for rows and labels, 600 for titles and numbers. */
export const fonts = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
} as const;
