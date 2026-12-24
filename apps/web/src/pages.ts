import type { ComponentType } from 'react';

export interface Page {
  path: string;
  title: string;
  /** Each page is its own file, fetched when needed and ahead of time by `preloadPages`. */
  load: () => Promise<{ default: ComponentType }>;
}

/** Pages behind the sign-in, inside the app shell. */
export const PAGES: readonly Page[] = [
  {
    path: '/',
    title: 'Home',
    load: () =>
      import('@/features/overview/overview-page').then((m) => ({ default: m.OverviewPage })),
  },
  {
    path: '/transactions',
    title: 'Transactions',
    load: () =>
      import('@/features/transactions/transactions-page').then((m) => ({
        default: m.TransactionsPage,
      })),
  },
  {
    path: '/spending',
    title: 'Spending',
    load: () =>
      import('@/features/spending/spending-page').then((m) => ({ default: m.SpendingPage })),
  },
  {
    path: '/calendar',
    title: 'Calendar',
    load: () =>
      import('@/features/planner/calendar-page').then((m) => ({ default: m.CalendarPage })),
  },
  {
    path: '/forecast',
    title: 'Forecast',
    load: () =>
      import('@/features/forecast/forecast-page').then((m) => ({ default: m.ForecastPage })),
  },
  {
    path: '/budgets',
    title: 'Budgets',
    load: () => import('@/features/budgets/budgets-page').then((m) => ({ default: m.BudgetsPage })),
  },
  {
    path: '/goals',
    title: 'Goals',
    load: () => import('@/features/goals/goals-page').then((m) => ({ default: m.GoalsPage })),
  },
  {
    path: '/accounts',
    title: 'Accounts',
    load: () =>
      import('@/features/accounts/accounts-page').then((m) => ({ default: m.AccountsPage })),
  },
  {
    path: '/insights',
    title: 'Insights',
    load: () =>
      import('@/features/insights/insights-page').then((m) => ({ default: m.InsightsPage })),
  },
  {
    path: '/settings',
    title: 'Settings',
    load: () =>
      import('@/features/settings/settings-page').then((m) => ({ default: m.SettingsPage })),
  },
];

const ignore = () => undefined;

/**
 * Fetch the page being opened right away, alongside the sign-in check instead of after it, then
 * the others once the browser is idle, so switching pages never waits for a download.
 */
export function preloadPages(pathname: string): void {
  PAGES.find((p) => p.path === pathname)
    ?.load()
    .catch(ignore);
  const rest = () => PAGES.forEach((p) => p.load().catch(ignore));
  window.addEventListener('load', () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(rest, { timeout: 5_000 });
    else setTimeout(rest, 2_000);
  });
}
