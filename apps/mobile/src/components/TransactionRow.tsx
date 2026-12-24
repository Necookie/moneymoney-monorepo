import type { Account, Category } from '@mm/api-client';
import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { isAiEntry } from '@/lib/aiEntries';
import { categoryIcon } from '@/lib/entryIcons';
import { formatMoney, TYPE_LABEL } from '@/lib/format';
import type { LocalTransaction } from '@/lib/sync/types';
import { colors } from '@/lib/theme';
import { AiBadge } from './AiBadge';
import { Icon, type IconName } from './Icon';
import { RoundIcon, SmallButton, Text } from './ui';

/**
 * Signed display amount. Money in is "+" and heavier, money out is "−"; transfers are neither,
 * so they are gray and unsigned.
 */
export function displayAmount(tx: Pick<LocalTransaction, 'type' | 'amount'>): {
  text: string;
  className: string;
  weight: 'medium' | 'semibold';
} {
  switch (tx.type) {
    case 'expense':
      return {
        text: formatMoney(-Math.abs(tx.amount)),
        className: 'text-ink',
        weight: 'medium',
      };
    case 'income':
    case 'refund':
      return {
        text: formatMoney(Math.abs(tx.amount), { signed: true }),
        className: 'text-ink',
        weight: 'semibold',
      };
    case 'transfer':
      return { text: formatMoney(Math.abs(tx.amount)), className: 'text-muted', weight: 'medium' };
    case 'adjustment':
      return {
        text: formatMoney(tx.amount, { signed: true }),
        className: 'text-ink',
        weight: tx.amount > 0 ? 'semibold' : 'medium',
      };
  }
}

/** What the entry is called in lists: its description, else its category, else its kind. */
export function entryTitle(
  tx: Pick<LocalTransaction, 'type' | 'description'>,
  category: Category | undefined,
): string {
  return tx.description || category?.name || TYPE_LABEL[tx.type];
}

function entryIcon(tx: LocalTransaction, category: Category | undefined): IconName {
  if (tx.type === 'transfer') return 'arrow-left-right';
  if (tx.type === 'adjustment') return 'pencil';
  return categoryIcon(category);
}

export function SyncBadge({ tx }: { tx: Pick<LocalTransaction, 'syncState' | 'deletedAt'> }) {
  if (tx.syncState === 'synced') return null;
  const failed = tx.syncState === 'failed';
  return (
    <View className="flex-row items-center gap-1">
      <Icon
        name={failed ? 'circle-alert' : 'cloud-upload'}
        size={12}
        color={failed ? colors.negative : colors.muted}
        strokeWidth={2}
      />
      <Text weight="medium" className={`text-xs ${failed ? 'text-negative' : 'text-muted'}`}>
        {failed ? 'Failed' : tx.deletedAt ? 'Deleting' : 'Pending'}
      </Text>
    </View>
  );
}

export function TransactionRow({
  tx,
  accounts,
  categories,
  onPress,
  right,
}: {
  tx: LocalTransaction;
  accounts: Map<string, Account>;
  categories: Map<string, Category>;
  onPress?: () => void;
  /** Action after the amount, outside the row's own tap area. */
  right?: ReactNode;
}) {
  const amount = displayAmount(tx);
  const category = tx.categoryId ? categories.get(tx.categoryId) : undefined;
  const account = accounts.get(tx.accountId)?.name ?? 'Unknown account';
  const title = entryTitle(tx, category);
  const meta =
    tx.type === 'transfer'
      ? `${account} to ${(tx.counterAccountId && accounts.get(tx.counterAccountId)?.name) || 'unknown account'}`
      : [category && category.name !== title ? category.name : null, account]
          .filter(Boolean)
          .join(' · ');
  return (
    <View className="flex-row items-center gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${amount.text}, ${meta}${isAiEntry(tx) ? ', added by AI' : ''}${tx.syncState !== 'synced' ? `, ${tx.syncState}` : ''}`}
        onPress={onPress}
        className="min-h-[52px] flex-1 flex-row items-center gap-3 py-1.5 active:opacity-60"
      >
        <RoundIcon name={entryIcon(tx, category)} />
        <View className="flex-1">
          <View className="flex-row items-center gap-1.5">
            <Text weight="medium" numberOfLines={1} className="shrink">
              {title}
            </Text>
            {isAiEntry(tx) ? <AiBadge /> : null}
          </View>
          <View className="flex-row items-center gap-2">
            <Text className="shrink text-xs text-muted" numberOfLines={1}>
              {meta}
            </Text>
            <SyncBadge tx={tx} />
          </View>
        </View>
        <Text weight={amount.weight} tabular className={amount.className}>
          {amount.text}
        </Text>
      </Pressable>
      {right}
    </View>
  );
}

/** Stands in for an entry that was just undone, so it can still be put back. */
export function RemovedRow({ title, onPutBack }: { title: string; onPutBack: () => void }) {
  return (
    <View className="min-h-[52px] flex-row items-center gap-3">
      <Text className="flex-1 text-muted" numberOfLines={1}>
        {title} removed
      </Text>
      <SmallButton label="Put back" accessibilityLabel={`Put back ${title}`} onPress={onPutBack} />
    </View>
  );
}
