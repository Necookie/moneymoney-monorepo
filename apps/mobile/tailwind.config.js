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
      borderRadius: { button: '6px', input: '10px', card: '14px', 'card-lg': '16px' },
      fontFamily: {
        sans: ['Geist_400Regular'],
        medium: ['Geist_500Medium'],
        semibold: ['Geist_600SemiBold'],
      },
      fontSize: {
        xs: ['12px', '16px'],
        sm: ['13px', '18px'],
        base: ['15px', '22px'],
        lg: ['17px', '24px'],
        xl: ['20px', '28px'],
        '2xl': ['24px', '30px'],
        '3xl': ['30px', '36px'],
        display: ['40px', '44px'],
      },
    },
  },
  plugins: [],
};
