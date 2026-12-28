import { useUser } from '@clerk/expo';
import type { OccurrenceDto } from '@mm/api-client';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AiBadge } from '@/components/AiBadge';
import { BankCard } from '@/components/BankCard';
import type { IconName } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { UpdateBanner } from '@/components/UpdateBanner';
import {
  Banner,
  Button,
  Card,
  ErrorCard,
  IconButton,
  ListRow,
  RoundIcon,
  SectionTitle,
  SmallButton,
  Text,
} from '@/components/ui';
import { useCachedQuery } from '@/hooks/useCachedQuery';
import { useLocalAccounts, useLocalSettings, useLocalUpcoming } from '@/hooks/useLocalData';
import { useLocalQuery } from '@/hooks/useLocalQuery';
import { countAiAddedOn } from '@/lib/aiEntries';
import { errorMessage, getApi } from '@/lib/api';
import { config } from '@/lib/config';
import { accountIcon } from '@/lib/entryIcons';
import { formatMoney, timeAgo, today, weekdayDate } from '@/lib/format';
import { syncNow } from '@/lib/sync/runtime';

const ACCOUNTS_SHOWN = 3;

function QuickAction({ icon, label, href }: { icon: IconName; label: string; href: Href }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(href)}
      className="flex-1 items-center gap-1.5 active:opacity-60"
    >
      <RoundIcon name={icon} size={48} />
      <Text weight="medium" className="text-xs" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Reminder to check what an AI assistant recorded today. */
function AiAddedToday({ count }: { count: number }) {
  if (!count) return null;
  return (
    <Card soft className="flex-row items-center gap-2 py-0 pr-2.5">
      <AiBadge />
      <Text className="flex-1" numberOfLines={1}>
        {count} {count === 1 ? 'entry' : 'entries'} added today
      </Text>
      <SmallButton label="Review" onSoft onPress={() => router.navigate('/activity')} />
    </Card>
  );
}

function NextBill({ bill, t }: { bill: OccurrenceDto; t: string }) {
  return (
    <View className="gap-1">
      <SectionTitle>Next bill</SectionTitle>
      <ListRow
        icon="receipt"
        title={bill.name}
        subtitle={`${bill.overdue ? 'Overdue since' : 'Due'} ${weekdayDate(bill.date, t)}`}
        alert={bill.overdue}
        right={formatMoney(bill.amount)}
        chevron={false}
        onPress={() => router.push('/plan')}
      />
    </View>
  );
}

export default function HomeScreen() {
  const t = today();
  const { user } = useUser();
  const dashboard = useCachedQuery(['dashboard'], () => getApi().dashboard());
  const local = useLocalAccounts();
  const localUpcoming = useLocalUpcoming();
  const features = useLocalSettings().data?.features;
  const aiToday = useLocalQuery(
    async (s) => countAiAddedOn(await s.listTransactions(), t, config.timeZone),
    [t],
  );
  const [refreshing, setRefreshing] = useState(false);

  const d = dashboard.data?.data;
  const unsynced = local.data?.unsyncedCount ?? 0;
  const accounts = (local.data?.accounts ?? []).filter((a) => !a.archived);
  const nextBill = (d?.upcoming ?? localUpcoming.data ?? []).find(
    (o) => o.direction === 'outflow' && !o.settled && !o.skipped,
  );
  const critical = d?.alertCounts.critical ?? 0;

  const refresh = async () => {
    setRefreshing(true);
    try {
      await syncNow({ force: true });
      await dashboard.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen
      title={user?.firstName ? `Hi, ${user.firstName}` : 'Home'}
      right={<IconButton icon="menu" label="Open menu" onPress={() => router.push('/menu')} />}
      refreshing={refreshing}
      onRefresh={refresh}
    >
      <UpdateBanner />

      {dashboard.isError && !d ? (
        <ErrorCard message={errorMessage(dashboard.error)} onRetry={() => dashboard.refetch()} />
      ) : (
        <View className="gap-2">
          <BankCard
            label="Safe to spend"
            value={d?.safeToSpend}
            accessibilityHint={features?.forecast !== false ? 'Opens the forecast' : undefined}
            onPress={features?.forecast !== false ? () => router.push('/forecast') : undefined}
          />
          {/* The server works this figure out, so say when it is behind this phone. */}
          {dashboard.data?.fromCache ? (
            <Text className="text-xs text-muted">
              Offline. Last worked out {timeAgo(new Date(dashboard.data.fetchedAt).toISOString())}
              {unsynced ? `, without ${unsynced} newer change${unsynced === 1 ? '' : 's'}` : ''}.
            </Text>
          ) : unsynced ? (
            <Text className="text-xs text-muted">
              Not counting {unsynced} change{unsynced === 1 ? '' : 's'} still syncing.
            </Text>
          ) : null}
        </View>
      )}

      <View className="flex-row">
        <QuickAction icon="arrow-left-right" label="Transfer" href="/quick-add?type=transfer" />
        {features?.calendar !== false ? (
          <QuickAction icon="calendar" label="Calendar" href="/plan" />
        ) : null}
        {features?.forecast !== false ? (
          <QuickAction icon="chart-line" label="Forecast" href="/forecast" />
        ) : null}
        {features?.afford !== false ? (
          <QuickAction icon="shield-check" label="Afford it?" href="/afford" />
        ) : null}
      </View>

      {critical > 0 && features?.insights !== false ? (
        <Banner
          tone="negative"
          icon="triangle-alert"
          title={`${critical} urgent warning${critical === 1 ? '' : 's'}`}
          action={<SmallButton label="See why" onSoft onPress={() => router.push('/insights')} />}
        />
      ) : null}

      <AiAddedToday count={aiToday.data ?? 0} />

      {accounts.length ? (
        <View className="gap-1">
          <SectionTitle
            right={
              features?.accounts !== false ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="See all accounts"
                  hitSlop={12}
                  onPress={() => router.navigate('/accounts')}
                >
                  <Text weight="semibold" className="text-sm underline">
                    See all
                  </Text>
                </Pressable>
              ) : null
            }
          >
            Accounts
          </SectionTitle>
          <View>
            {accounts.slice(0, ACCOUNTS_SHOWN).map((a) => (
              <ListRow
                key={a.id}
                icon={accountIcon(a.type)}
                title={a.name}
                right={formatMoney(a.balance)}
                chevron={false}
                onPress={() =>
                  router.navigate({
                    pathname: '/activity',
                    params: { account: a.id, category: '', month: '' },
                  })
                }
              />
            ))}
          </View>
        </View>
      ) : local.data ? (
        <Card soft className="gap-3">
          <View>
            <Text weight="medium">Start with an account</Text>
            <Text className="text-xs text-muted">
              Add your cash, bank or e-wallet, then record money with the + button. You can also
              load demo data in Settings.
            </Text>
          </View>
          <Button label="Add an account" onPress={() => router.navigate('/accounts')} />
        </Card>
      ) : null}

      {nextBill && features?.calendar !== false ? <NextBill bill={nextBill} t={t} /> : null}
    </Screen>
  );
}
