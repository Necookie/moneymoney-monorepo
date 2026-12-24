import type { AppFeature, AppFeatures } from '@mm/types';
import type { IconName } from '@/components/icons/icon';

export interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: IconName;
  feature?: AppFeature;
}

export interface NavSection {
  /** null = the main pages, shown without a heading. */
  title: string | null;
  items: readonly NavItem[];
}

/** The same places, names and order as the mobile app. */
export const MAIN_NAV: readonly NavItem[] = [
  { href: '/', label: 'Home', description: 'Safe to spend', icon: 'overview' },
  {
    href: '/transactions',
    label: 'Transactions',
    description: 'Everything recorded',
    icon: 'receipt',
  },
  { href: '/spending', label: 'Spending', description: 'Where it goes', icon: 'budgets' },
  {
    href: '/accounts',
    label: 'Accounts',
    description: 'What you have and owe',
    icon: 'wallet',
    feature: 'accounts',
  },
];

/** Settings: last in the phone menu, at the bottom of the sidebar. */
export const APP_NAV: NavSection = {
  title: 'App',
  items: [
    {
      href: '/settings',
      label: 'Settings',
      description: 'Features, data and account',
      icon: 'settings',
    },
  ],
};

export const MENU_NAV: readonly NavSection[] = [
  {
    title: 'Look ahead',
    items: [
      {
        href: '/calendar',
        label: 'Calendar',
        description: 'Planned bills and income',
        icon: 'calendar',
        feature: 'calendar',
      },
      {
        href: '/forecast',
        label: 'Forecast',
        description: 'Projected balance',
        icon: 'forecast',
        feature: 'forecast',
      },
    ],
  },
  {
    title: 'Money',
    items: [
      {
        href: '/budgets',
        label: 'Budgets',
        description: 'Monthly limits',
        icon: 'sliders',
        feature: 'budgets',
      },
      {
        href: '/goals',
        label: 'Goals',
        description: 'Savings targets',
        icon: 'goals',
        feature: 'goals',
      },
      {
        href: '/insights',
        label: 'Insights',
        description: 'Health and spending warnings',
        icon: 'warning',
        feature: 'insights',
      },
    ],
  },
  APP_NAV,
];

export function visibleItems(
  items: readonly NavItem[],
  features: Partial<AppFeatures> | undefined,
): NavItem[] {
  return items.filter((item) => !item.feature || features?.[item.feature] !== false);
}

export function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
