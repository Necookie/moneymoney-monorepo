import type { Category } from '@mm/api-client';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '@/components/Screen';
import {
  Card,
  EmptyState,
  MainNumber,
  ProgressBar,
  RoundIcon,
  Skeleton,
  SmallButton,
  Text,
} from '@/components/ui';
import { useCachedQuery } from '@/hooks/useCachedQuery';
import { useLocalCategories, useLocalSettings } from '@/hooks/useLocalData';
import { useLocalQuery } from '@/hooks/useLocalQuery';
import { getApi } from '@/lib/api';
import { categoryIcon } from '@/lib/entryIcons';
import { formatMoney, monthName, today } from '@/lib/format';
import {
  monthCategories,
  monthElapsedPercent,
  spendingByMonth,
  type CategorySpending,
  type MonthSpending,
} from '@mm/finance-engine';
import { syncNow } from '@/lib/sync/runtime';

const MONTHS_SHOWN = 6;
const BAR_HEIGHT = 110;

function MonthBars({
  months,
  selected,
  onSelect,
}: {
  months: MonthSpending[];
  selected: string;
  onSelect: (month: string) => void;
}) {
  const highest = Math.max(1, ...months.map((m) => m.total));
  return (
    <View className="flex-row">
      {months.map((m) => {
        const active = m.month === selected;
        return (
          <Pressable
            key={m.month}
            accessibilityRole="button"
            accessibilityLabel={`${monthName(m.month)}, ${formatMoney(m.total)}`}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(m.month)}
            className="flex-1 items-center justify-end gap-2 active:opacity-60"
            style={{ height: BAR_HEIGHT + 30 }}
          >
            <View
              className={`w-7 rounded-md ${active ? 'bg-ink' : 'bg-border'}`}
              style={{ height: Math.max(3, (Math.max(0, m.total) / highest) * BAR_HEIGHT) }}
            />
            <Text
              weight={active ? 'semibold' : 'regular'}
              className={`text-xs ${active ? 'text-ink' : 'text-muted'}`}
            >
              {monthName(m.month).slice(0, 3)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** This month's budget, as of the last sync. Only budgeted spending counts against it. */
function BudgetPanel({ date }: { date: string }) {
  const dashboard = useCachedQuery(['dashboard'], () => getApi().dashboard());
  if (!dashboard.data) return null;
  const { limit = 0, spent = 0 } = dashboard.data.data.budget ?? {};
  if (limit <= 0) {
    return (
      <Card soft className="flex-row items-center justify-between py-0">
        <Text weight="medium">No monthly budget yet</Text>
        <SmallButton label="Set one" onSoft onPress={() => router.push('/budgets')} />
      </Card>
    );
  }
  const left = limit - spent;
  const used = Math.round((Math.max(0, spent) * 100) / limit);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens budgets"
      onPress={() => router.push('/budgets')}
      className="active:opacity-60"
    >
      <Card soft className="gap-2.5 py-3">
        <View className="flex-row items-center justify-between gap-3">
          <Text weight="medium">Budget</Text>
          <Text tabular className={`text-xs ${left < 0 ? 'text-negative' : 'text-muted'}`}>
            {left < 0
              ? `${formatMoney(-left)} over ${formatMoney(limit, { compactZeroCents: true })}`
              : `${formatMoney(left)} left of ${formatMoney(limit, { compactZeroCents: true })}`}
          </Text>
        </View>
        <ProgressBar value={spent / limit} over={left < 0} />
        <Text className="text-xs text-muted">
          {used}% used with {monthElapsedPercent(date)}% of the month gone
        </Text>
      </Card>
    </Pressable>
  );
}

function CategoryRow({
  spending,
  category,
  month,
}: {
  spending: CategorySpending;
  category: Category | undefined;
  month: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Shows these entries"
      onPress={() =>
        router.navigate({
          pathname: '/activity',
          params: { account: '', category: spending.categoryId ?? 'none', month },
        })
      }
      className="flex-row items-center gap-3 active:opacity-60"
      style={{ minHeight: 52 }}
    >
      <RoundIcon name={categoryIcon(category)} />
      <View className="flex-1 gap-1.5">
        <Text weight="medium" numberOfLines={1}>
          {category?.name ?? 'No category'}
        </Text>
        <View
          className="h-1 rounded-full bg-ink"
          style={{ width: `${Math.max(1, spending.share * 100)}%` }}
        />
      </View>
      <View className="items-end">
        <Text weight="medium" tabular>
          {formatMoney(spending.amount)}
        </Text>
        <Text tabular className="text-xs text-muted">
          {spending.percent === 0 && spending.amount > 0 ? '<1' : spending.percent}%
        </Text>
      </View>
    </Pressable>
  );
}

export default function SpendingScreen() {
  const t = today();
  const entries = useLocalQuery((s) => s.listTransactions(), []);
  const categories = useLocalCategories();
  const settings = useLocalSettings();
  const [picked, setPicked] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Rows deleted on this phone are kept until the server confirms; they no longer count.
  const visible = useMemo(() => entries.data?.filter((tx) => !tx.deletedAt) ?? [], [entries.data]);
  const months = useMemo(() => spendingByMonth(visible, t, MONTHS_SHOWN), [visible, t]);
  const thisMonth = months[months.length - 1]!;
  const selected = months.find((m) => m.month === picked) ?? thisMonth;
  const byCategory = useMemo(
    () => monthCategories(visible, selected.month),
    [visible, selected.month],
  );
  const categoryMap = useMemo(
    () => new Map((categories.data ?? []).map((c) => [c.id, c])),
    [categories.data],
  );
  const showBudget =
    settings.data?.features?.budgets !== false && selected.month === thisMonth.month;

  return (
    <Screen
      title="Spending"
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        try {
          await syncNow({ force: true });
        } finally {
          setRefreshing(false);
        }
      }}
    >
      <MainNumber
        label={`Spent in ${monthName(selected.month)}`}
        value={entries.data ? selected.total : undefined}
        caption="Transfers are not counted"
      />
      {entries.data ? (
        <MonthBars months={months} selected={selected.month} onSelect={setPicked} />
      ) : (
        <Skeleton className="h-36 w-full" />
      )}
      {showBudget && entries.data ? <BudgetPanel date={t} /> : null}
      {byCategory.length ? (
        <View>
          {byCategory.map((c) => (
            <CategoryRow
              key={c.categoryId ?? 'none'}
              spending={c}
              month={selected.month}
              category={c.categoryId ? categoryMap.get(c.categoryId) : undefined}
            />
          ))}
        </View>
      ) : entries.data ? (
        <EmptyState
          icon="chart-pie"
          title={`Nothing spent in ${monthName(selected.month)}`}
          body="Expenses you record show up here by category."
        />
      ) : null}
    </Screen>
  );
}
