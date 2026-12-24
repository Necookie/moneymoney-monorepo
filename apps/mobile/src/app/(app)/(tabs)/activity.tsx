import type { Account, Category } from '@mm/api-client';
import type { TransactionType } from '@mm/types';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DemoBanner } from '@/components/DemoBanner';
import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/Screen';
import { SyncNotice } from '@/components/SyncNotice';
import { TransactionRow } from '@/components/TransactionRow';
import { Banner, Button, Chip, Divider, EmptyState, SmallButton, Text } from '@/components/ui';
import { useLocalAccounts, useLocalCategories } from '@/hooks/useLocalData';
import { useNavBarSpace } from '@/hooks/useNavBarSpace';
import { useLocalQuery } from '@/hooks/useLocalQuery';
import { queryTransactions } from '@/lib/db/queries';
import { relativeDay, today } from '@/lib/format';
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

type ListItem = { kind: 'header'; date: string } | { kind: 'tx'; tx: LocalTransaction };

export default function ActivityScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const types = FILTERS.find((f) => f.value === filter)?.types;
  const [q, setQ] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const status = useSyncStatus();
  const navBarSpace = useNavBarSpace();
  const accounts = useLocalAccounts();
  const categories = useLocalCategories();
  const list = useLocalQuery((s) => queryTransactions(s.db, { types, q, limit: 500 }), [filter, q]);

  const accountMap = useMemo(
    () => new Map<string, Account>((accounts.data?.accounts ?? []).map((a) => [a.id, a])),
    [accounts.data],
  );
  const categoryMap = useMemo(
    () => new Map<string, Category>((categories.data ?? []).map((c) => [c.id, c])),
    [categories.data],
  );

  const items = useMemo<ListItem[]>(() => {
    const out: ListItem[] = [];
    let last = '';
    for (const tx of list.data ?? []) {
      if (tx.occurredOn !== last) {
        out.push({ kind: 'header', date: tx.occurredOn });
        last = tx.occurredOn;
      }
      out.push({ kind: 'tx', tx });
    }
    return out;
  }, [list.data]);

  const refresh = async () => {
    setRefreshing(true);
    try {
      await syncNow({ force: true });
    } finally {
      setRefreshing(false);
    }
  };

  const t = today();

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-canvas">
      <DemoBanner />
      <ScreenHeader title="Transactions" />
      <SyncNotice />
      <View className="gap-2 px-4 pb-2">
        <View className="min-h-12 flex-row items-center gap-2 rounded-input border border-border-strong bg-card px-3">
          <Icon name="search" size={18} color={colors.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search description, category, account"
            placeholderTextColor={colors.subtle}
            className="flex-1 text-base text-ink"
            style={{ fontFamily: fonts.regular }}
            returnKeyType="search"
            accessibilityLabel="Search transactions"
          />
          {q ? (
            <Text
              className="text-sm text-muted"
              onPress={() => setQ('')}
              accessibilityRole="button"
            >
              Clear
            </Text>
          ) : null}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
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
      </View>

      {status.notices.length > 0 ? (
        <View className="px-4 pb-2">
          <Banner
            tone="warning"
            icon="triangle-alert"
            title={`${status.notices.length} change${status.notices.length === 1 ? '' : 's'} not applied as entered`}
            body={status.notices
              .slice(0, 3)
              .map(
                (n) =>
                  `${n.kind === 'conflict' ? 'Kept the server copy' : 'Rejected'} — ${n.message}`,
              )
              .join('\n')}
            action={<SmallButton label="Dismiss" onSoft onPress={() => dismissNotices()} />}
          />
        </View>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(item) => (item.kind === 'header' ? `h${item.date}` : item.tx.id)}
        contentContainerClassName="px-4"
        contentContainerStyle={{ paddingBottom: navBarSpace }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.ink}
            colors={[colors.ink]}
          />
        }
        renderItem={({ item }) =>
          item.kind === 'header' ? (
            <View className="pb-1 pt-4">
              <Text weight="semibold" className="text-sm text-muted">
                {relativeDay(item.date, t)}
              </Text>
              <Divider className="mt-1" />
            </View>
          ) : (
            <TransactionRow
              tx={item.tx}
              accounts={accountMap}
              categories={categoryMap}
              onPress={() =>
                router.push({ pathname: '/transaction/[id]', params: { id: item.tx.id } })
              }
            />
          )
        }
        ListEmptyComponent={
          list.loading ? undefined : q || filter !== 'all' ? (
            <EmptyState icon="search" title="No matches" body="Try another search or filter." />
          ) : (
            <EmptyState
              icon="receipt"
              title="No transactions yet"
              body="Log your first expense or income. It saves instantly, even offline."
              action={
                <Button
                  label="Quick add"
                  variant="primary"
                  icon="plus"
                  onPress={() => router.push('/quick-add')}
                />
              }
            />
          )
        }
      />
    </SafeAreaView>
  );
}
