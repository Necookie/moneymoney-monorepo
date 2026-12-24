import { formatMoney } from '@mm/finance-engine';

/** "₱29,871.50" as "₱29,871" and ".50", so the centavos can be set smaller. */
export function splitMoney(
  value: number,
  options: { signed?: boolean } = {},
): { whole: string; cents: string } {
  const text = formatMoney(value, options);
  return { whole: text.slice(0, -3), cents: text.slice(-3) };
}
