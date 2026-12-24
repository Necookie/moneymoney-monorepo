/** Public configuration, inlined at build time. */
export const API_URL = (
  import.meta.env.VITE_API_URL || 'https://api-moneymoney.dheynorlanda.me'
).replace(/\/+$/, '');

export const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ?? '';
