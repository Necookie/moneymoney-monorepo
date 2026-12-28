import type { Account, Category } from '@mm/api-client';
import type { TransactionType } from '@mm/types';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DemoBanner } from '@/components/DemoBanner';
import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/Screen';
import { SyncNotice } from '@/components/SyncNotice';
import { entryTitle, RemovedRow, TransactionRow } from '@/components/TransactionRow';
import {
  Banner,
  Button,
  Chip,
  EmptyState,
  IconButton,
  Label,
  MainNumber,
  SmallButton,
  Text,
} from '@/components/ui';
import { useLocalAccounts, useLocalCategories } from '@/hooks/useLocalData';
import { useLocalQuery } from '@/hooks/useLocalQuery';
import { useNavBarSpace } from '@/hooks/useNavBarSpace';
import { useUndoneEntries } from '@/hooks/useUndoneEntries';
import { isAiEntry } from '@/lib/aiEntries';
import { queryTransactions } from '@/lib/db/queries';
import { dayHeading, formatMoney, monthName, today } from '@/lib/format';
import { monthFlow } from '@mm/finance-engine';
import { dismissNotices, syncNow, useSyncStatus } from '@/lib/sync/runtime';
import type { LocalTransaction } from '@/lib/sync/types';
import { colors, fonts } from '@/lib/theme';

type Filter = 'all' | 'expense' | 'income' | 'transfer';

const FILTERS: { value: Filter; label: string; types?: TransactionType[] }[] = [
  { value: 'all', label: 'All' },
  // Refunds give back spending, so they belong with it.
  { value: 'expense', label: 'Expenses', types: ['expense', 'refund'] },
  { value: 'income', label: 'Income', types: ['income'] },
  { value: 'transfer', label: 'Transfers', types: ['transfer'] },
];

type ListItem =
  { kind: 'day'; date: string } | { kind: 'entry'; tx: LocalTransaction; removed: boolean };

/** Day headings and entries, newest first, with undone entries left in their place. */
function groupByDay(
  entries: readonly LocalTransaction[],
  undone: readonly LocalTransaction[],
): ListItem[] {
  const removedIds = new Set(undone.map((tx) => tx.id));
  const rows = [...entries.filter((tx) => !removedIds.has(tx.id)), ...undone];
  if (undone.length) {
    rows.sort(
      (a, b) => b.occurredOn.localeCompare(a.occurredOn) || b.createdAt.localeCompare(a.createdAt),
    );
  }
  const out: ListItem[] = [];
  let last = '';
  for (const tx of rows) {
    if (tx.occurredOn !== last) {
      out.push({ kind: 'day', date: tx.occurredOn });
      last = tx.occurredOn;
    }
    out.push({ kind: 'entry', tx, removed: removedIds.has(tx.id) });
  }
  return out;
}

function SearchField({ value, onChange }: { value: string; onChange: (q: string) => void }) {
  return (
    <View className="px-4 pb-2">
      <View className="h-12 flex-row items-center gap-2 rounded-full bg-soft px-4">
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput
          autoFocus
          value={value}
          onChangeText={onChange}
          placeholder="Description, category or account"
          placeholderTextColor={colors.muted}
          className="flex-1 text-base text-ink"
          style={{ fontFamily: fonts.regular }}
          returnKeyType="search"
          accessibilityLabel="Search transactions"
        />
      </View>
    </View>
  );
}

/** Changes the server refused or overrode since the last look. */
function NoticesBanner() {
  const { notices } = useSyncStatus();
  if (!notices.length) return null;
  return (
    <Banner
      tone="warning"
      icon="triangle-alert"
      title={`${notices.length} change${notices.length === 1 ? '' : 's'} not applied as entered`}
      body={notices
        .slice(0, 3)
        .map((n) => `${n.kind === 'conflict' ? 'Kept the server copy' : 'Rejected'}: ${n.message}`)
        .join('\n')}
      action={<SmallButton label="Dismiss" onSoft onPress={() => dismissNotices()} />}
    />
  );
}

export default function ActivityScreen() {
  const t = today();
  const navBarSpace = useNavBarSpace();
  /** Set when opened from an account, or from a category on Spending. */
  const {
    account: accountId,
    category: categoryId,
    month,
  } = useLocalSearchParams<{ account?: string; category?: string; month?: string }>();
  const narrowed = !!(accountId || categoryId || month);
  const [filter, setFilter] = useState<Filter>('all');
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const types = FILTERS.find((f) => f.value === filter)?.types;
  const { undone, undo, putBack } = useUndoneEntries();
  const accounts = useLocalAccounts();
  const categories = useLocalCategories();
  const list = useLocalQuery(
    (s) =>
      queryTransactions(s.db, {
        // Without a category, only spending is meant: transfers never have one.
        types: types ?? (categoryId === 'none' ? ['expense', 'refund'] : undefined),
        accountId: accountId || undefined,
        categoryId: categoryId || undefined,
        month: month || undefined,
        q,
        limit: 500,
      }),
    [filter, accountId, categoryId, month, q],
  );
  const flow = useLocalQuery(
    async (s) => {
      const entries = await s.listTransactions();
      return monthFlow(
        entries.filter((tx) => !tx.deletedAt),
        t,
      );
    },
    [t],
  );

  const accountMap = useMemo(
    () => new Map<string, Account>((accounts.data?.accounts ?? []).map((a) => [a.id, a])),
    [accounts.data],
  );
  const categoryMap = useMemo(
    () => new Map<string, Category>((categories.data ?? []).map((c) => [c.id, c])),
    [categories.data],
  );
  const items = useMemo(() => {
    const shown = q
      ? []
      : undone.filter(
          (tx) =>
            (!types || types.includes(tx.type)) &&
            (!accountId || tx.accountId === accountId || tx.counterAccountId === accountId) &&
            (!categoryId || (tx.categoryId ?? 'none') === categoryId) &&
            (!month || tx.occurredOn.startsWith(month.slice(0, 7))),
        );
    return groupByDay(list.data ?? [], shown);
  }, [list.data, undone, q, types, accountId, categoryId, month]);

  const titleOf = (tx: LocalTransaction) =>
    entryTitle(tx, tx.categoryId ? categoryMap.get(tx.categoryId) : undefined);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await syncNow({ force: true });
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-canvas">
      <DemoBanner />
      <ScreenHeader
        title="Transactions"
        right={
          <IconButton
            icon={searching ? 'x' : 'search'}
            label={searching ? 'Close search' : 'Search'}
            onPress={() => {
              setSearching(!searching);
              setQ('');
            }}
          />
        }
      />
      <SyncNotice />
      {searching ? <SearchField value={q} onChange={setQ} /> : null}

      <FlatList
        data={items}
        keyExtractor={(item) => (item.kind === 'day' ? `day:${item.date}` : item.tx.id)}
        contentContainerClassName="px-4"
        contentContainerStyle={{ paddingBottom: navBarSpace }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.ink}
            colors={[colors.ink]}
          />
        }
        ListHeaderComponent={
          <View className="gap-2">
            {searching ? null : (
              <MainNumber
                label="Net this month"
                value={flow.data?.net}
                signed
                caption={
                  flow.data
                    ? `${formatMoney(flow.data.income)} in, ${formatMoney(flow.data.spent)} out`
                    : ' '
                }
              />
            )}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-1.5"
              keyboardShouldPersistTaps="handled"
            >
              {FILTERS.map((f) => (
                <Chip
                  key={f.value}
                  label={f.label}
                  selected={filter === f.value}
                  onPress={() => setFilter(f.value)}
                />
              ))}
            </ScrollView>
            {narrowed ? (
              <View className="flex-row items-center justify-between rounded-card bg-soft pl-4 pr-2.5">
                <Text className="flex-1" numberOfLines={1}>
                  Only{' '}
                  {[
                    accountId ? (accountMap.get(accountId)?.name ?? 'one account') : null,
                    categoryId === 'none'
                      ? 'No category'
                      : categoryId
                        ? (categoryMap.get(categoryId)?.name ?? 'one category')
                        : null,
                    month ? monthName(month) : null,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
                <SmallButton
                  label="Show all"
                  onSoft
                  onPress={() => router.setParams({ account: '', category: '', month: '' })}
                />
              </View>
            ) : null}
            <NoticesBanner />
          </View>
        }
        renderItem={({ item }) =>
          item.kind === 'day' ? (
            <Label className="pb-1 pt-3">{dayHeading(item.date, t)}</Label>
          ) : item.removed ? (
            <RemovedRow title={titleOf(item.tx)} onPutBack={() => putBack(item.tx)} />
          ) : (
            <TransactionRow
              tx={item.tx}
              accounts={accountMap}
              categories={categoryMap}
              right={
                isAiEntry(item.tx) ? (
                  <SmallButton
                    label="Undo"
                    accessibilityLabel={`Undo ${titleOf(item.tx)}`}
                    onPress={() => undo(item.tx)}
                  />
                ) : null
              }
              onPress={() =>
                router.push({ pathname: '/transaction/[id]', params: { id: item.tx.id } })
              }
            />
          )
        }
        ListEmptyComponent={
          list.loading ? undefined : q || narrowed || filter !== 'all' ? (
            <EmptyState icon="search" title="No matches" body="Try another search or filter." />
          ) : (
            <EmptyState
              icon="receipt"
              title="No transactions yet"
              body="Add your first expense or income. It saves right away, even offline."
              action={<Button label="Add" icon="plus" onPress={() => router.push('/quick-add')} />}
            />
          )
        }
      />
    </SafeAreaView>
  );
}
