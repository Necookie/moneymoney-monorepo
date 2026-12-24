import { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '@/components/Screen';
import { FeatureGate } from '@/components/FeatureDisabled';
import { ACCOUNT_TYPE_LABEL, NewAccountSheet } from '@/components/NewAccountSheet';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  Label,
  Money,
  Row,
  SectionTitle,
  Text,
} from '@/components/ui';
import { useLocalAccounts } from '@/hooks/useLocalData';
import { formatMoney, timeAgo } from '@/lib/format';
import { syncNow, useSyncStatus } from '@/lib/sync/runtime';

export default function AccountsScreen() {
  return (
    <FeatureGate
      feature="accounts"
      close={false}
      title="Accounts"
      featureName="Accounts"
      description="Enable Accounts in Settings to view balances and manage accounts."
    >
      <AccountsContent />
    </FeatureGate>
  );
}

function AccountsContent() {
  const local = useLocalAccounts();
  const status = useSyncStatus();
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const accounts = local.data?.accounts ?? [];
  const open = accounts.filter((a) => !a.archived);
  const archived = accounts.filter((a) => a.archived);

  let assets = 0;
  let liabilities = 0;
  for (const a of accounts) {
    if (a.type === 'credit') liabilities -= a.balance;
    else assets += a.balance;
  }

  return (
    <Screen
      title="Accounts"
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
      <Card className="gap-2">
        <Label>Net position</Label>
        <Money value={local.data?.net ?? 0} className="text-3xl" tone="auto" weight="semibold" />
        <Row className="gap-4">
          <Text className="text-sm text-muted">Assets {formatMoney(assets)}</Text>
          <Text className="text-sm text-muted">Owed {formatMoney(liabilities)}</Text>
        </Row>
        {local.data?.unsyncedCount ? (
          <Text className="text-xs text-warning">
            Includes {local.data.unsyncedCount} unsynced change
            {local.data.unsyncedCount === 1 ? '' : 's'} from this phone.
          </Text>
        ) : null}
        <Text className="text-xs text-muted">
          Server balances as of the last sync ({timeAgo(status.lastSyncedAt)}).
        </Text>
      </Card>

      {!local.loading && accounts.length === 0 ? (
        <EmptyState
          icon="wallet"
          title="No accounts yet"
          body="Add the places your money lives: cash, bank, e-wallet, card."
        />
      ) : null}

      {open.length ? (
        <Card className="gap-0 py-1">
          {open.map((a, i) => (
            <View key={a.id}>
              {i > 0 ? <Divider /> : null}
              <Row className="min-h-16 justify-between gap-3 py-2">
                <View className="flex-1">
                  <Text weight="medium" numberOfLines={1}>
                    {a.name}
                  </Text>
                  <Text className="text-sm text-muted">
                    {ACCOUNT_TYPE_LABEL[a.type]}
                    {a.isDemo ? ' · demo' : ''}
                  </Text>
                </View>
                <View className="items-end">
                  <Money value={a.balance} tone={a.balance < 0 ? 'negative' : 'ink'} />
                  {a.unsyncedDelta !== 0 ? (
                    <Text tabular className="text-xs text-warning">
                      {formatMoney(a.unsyncedDelta, { signed: true })} unsynced
                    </Text>
                  ) : null}
                </View>
              </Row>
            </View>
          ))}
        </Card>
      ) : null}

      {archived.length ? (
        <>
          <SectionTitle className="pt-2">Archived</SectionTitle>
          <Card className="gap-0 py-1">
            {archived.map((a) => (
              <Row key={a.id} className="min-h-12 justify-between py-2">
                <Text className="text-muted">{a.name}</Text>
                <Money value={a.balance} tone="muted" />
              </Row>
            ))}
          </Card>
        </>
      ) : null}

      <Button label="Add account" variant="primary" icon="plus" onPress={() => setCreating(true)} />
      <NewAccountSheet visible={creating} onClose={() => setCreating(false)} />
    </Screen>
  );
}
