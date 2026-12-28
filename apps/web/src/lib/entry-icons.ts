import type { AccountType, CategoryKind, TransactionType } from '@mm/types';
import type { IconName } from '@/components/icons/icon';

/** Icon keys the API stores on categories → icons in this app (same choices as mobile). */
export const CATEGORY_ICONS: Record<string, IconName> = {
  utensils: 'food',
  cart: 'cart',
  car: 'bus',
  bolt: 'zap',
  home: 'house',
  bag: 'bag',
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
  return (category?.icon && CATEGORY_ICONS[category.icon]) || 'tag';
}

export const ACCOUNT_ICON: Record<AccountType, IconName> = {
  cash: 'cash',
  bank: 'bank',
  ewallet: 'smartphone',
  savings: 'bank',
  credit: 'creditCard',
};

/** Icon for an entry: its category, or what kind of movement it is. */
export function entryIcon(
  type: TransactionType,
  category: { icon: string | null; kind: CategoryKind } | null | undefined,
): IconName {
  if (type === 'transfer') return 'transactions';
  if (type === 'adjustment') return 'sliders';
  return categoryIcon(category);
}
