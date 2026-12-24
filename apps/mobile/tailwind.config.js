/**
 * Class names for the palette in `src/lib/theme.ts`. Keep the two in sync: this file is loaded by
 * plain Node, so it cannot import the TypeScript one.
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: '#FFFFFF',
        card: '#FFFFFF',
        ink: '#000000',
        'ink-soft': '#000000',
        'surface-dark': '#000000',
        muted: '#595959',
        subtle: '#949494',
        'on-dark': '#D9D9D9',
        border: '#D9D9D9',
        'border-strong': '#949494',
        soft: '#F2F2F2',
        hover: '#F2F2F2',
        accent: '#E4F222',
        'accent-ink': '#000000',
        'accent-hover': '#D6E40F',
        positive: '#000000',
        'positive-soft': '#F2F2F2',
        negative: '#B42318',
        'negative-soft': '#F2F2F2',
        warning: '#000000',
        'warning-soft': '#F2F2F2',
        info: '#000000',
        'info-soft': '#F2F2F2',
        projection: '#595959',
      },
      borderRadius: { button: '999px', input: '14px', card: '16px', 'card-lg': '24px' },
      fontFamily: {
        sans: ['Geist_400Regular'],
        medium: ['Geist_500Medium'],
        semibold: ['Geist_600SemiBold'],
      },
      // Quiet sizes; only the one main number of a screen goes above 22.
      fontSize: {
        '2xs': ['11px', { lineHeight: '15px' }],
        xs: ['12px', { lineHeight: '16px' }],
        sm: ['13px', { lineHeight: '18px' }],
        base: ['14px', { lineHeight: '20px' }],
        lg: ['16px', { lineHeight: '22px', letterSpacing: '-0.3px' }],
        xl: ['18px', { lineHeight: '24px', letterSpacing: '-0.5px' }],
        '2xl': ['22px', { lineHeight: '28px', letterSpacing: '-0.75px' }],
        '3xl': ['28px', { lineHeight: '36px', letterSpacing: '-1.1px' }],
        '4xl': ['32px', { lineHeight: '40px', letterSpacing: '-1.3px' }],
        display: ['36px', { lineHeight: '44px', letterSpacing: '-1.45px' }],
      },
    },
  },
  plugins: [],
};
