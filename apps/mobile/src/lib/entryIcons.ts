import type { AccountType, CategoryKind } from '@mm/types';
import type { IconName } from '@/components/Icon';

/** Icon keys the API stores on categories → icons in this app. */
export const CATEGORY_ICONS: Record<string, IconName> = {
  utensils: 'food',
  cart: 'shopping-cart',
  car: 'bus',
  bolt: 'zap',
  home: 'house',
  bag: 'shopping-bag',
  heart: 'heart',
  film: 'film',
  book: 'book',
  device: 'smartphone',
  plane: 'plane',
  gift: 'gift',
  dots: 'ellipsis',
  briefcase: 'briefcase',
  laptop: 'laptop',
  coins: 'cash',
};

/** Icon for a category; ones without a known icon key get a plain tag. */
export function categoryIcon(
  category: { icon: string | null; kind: CategoryKind } | null | undefined,
): IconName {
  if (!category) return 'tag';
  return (category.icon && CATEGORY_ICONS[category.icon]) || 'tag';
}

const ACCOUNT_ICONS: Record<AccountType, IconName> = {
  cash: 'cash',
  bank: 'bank',
  ewallet: 'smartphone',
  savings: 'bank',
  credit: 'credit-card',
};

export function accountIcon(type: AccountType): IconName {
  return ACCOUNT_ICONS[type];
}
