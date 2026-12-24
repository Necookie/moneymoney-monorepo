import { colors, radii } from '@mm/design-tokens';

/** Runtime access to design tokens (SVG charts, icons, native props that can't take classes). */
export { colors, radii };

/** Three weights only: 400 for reading, 500 for rows and labels, 600 for titles and numbers. */
export const fonts = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
} as const;
