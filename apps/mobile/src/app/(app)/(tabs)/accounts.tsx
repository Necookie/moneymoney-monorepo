import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { FeatureGate } from '@/components/FeatureDisabled';
import { ACCOUNT_TYPE_LABEL, EditAccountSheet, NewAccountSheet } from '@/components/AccountForm';
import { Screen } from '@/components/Screen';
import {
  Button,
  EmptyState,
  IconButton,
  ListRow,
  MainNumber,
  SectionTitle,
  Text,
} from '@/components/ui';
import { useLocalAccounts } from '@/hooks/useLocalData';
import { accountIcon } from '@/lib/entryIcons';
import { formatMoney } from '@/lib/format';
import type { AccountWithLocal } from '@/lib/sync/balances';
import { syncNow } from '@/lib/sync/runtime';

export default function AccountsScreen() {
  return (
    <FeatureGate
      feature="accounts"
      close={false}
      title="Accounts"
      featureName="Accounts"
      description="Turn on Accounts in Settings to view balances and manage accounts."
    >
      <AccountsContent />
    </FeatureGate>
  );
}

function AccountRow({ account, onEdit }: { account: AccountWithLocal; onEdit: () => void }) {
  const details = [
    ACCOUNT_TYPE_LABEL[account.type],
    account.isDemo ? 'demo' : null,
    account.unsyncedDelta !== 0
      ? `${formatMoney(account.unsyncedDelta, { signed: true })} not synced yet`
      : null,
  ].filter(Boolean);
  return (
    <View className="flex-row items-center">
      <View className="flex-1">
        <ListRow
          icon={accountIcon(account.type)}
          title={account.name}
          subtitle={details.join(' · ')}
          right={formatMoney(account.balance)}
          chevron={false}
          onPress={() =>
            router.navigate({
              pathname: '/activity',
              params: { account: account.id, category: '', month: '' },
            })
          }
        />
      </View>
      <IconButton
        icon="ellipsis"
        plain
        label={`Edit ${account.name}`}
        className="-mr-3"
        onPress={onEdit}
      />
    </View>
  );
}

function AccountGroup({
  title,
  total,
  accounts,
  onEdit,
}: {
  title: string;
  total: number;
  accounts: AccountWithLocal[];
  onEdit: (account: AccountWithLocal) => void;
}) {
  if (!accounts.length) return null;
  return (
    <View className="gap-1">
      <SectionTitle right={formatMoney(total)}>{title}</SectionTitle>
      <View>
        {accounts.map((a) => (
          <AccountRow key={a.id} account={a} onEdit={() => onEdit(a)} />
        ))}
      </View>
    </View>
  );
}

function AccountsContent() {
  const local = useLocalAccounts();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AccountWithLocal | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const accounts = local.data?.accounts ?? [];
  // Archived accounts still count toward the net balance, so they stay visible in their own group.
  const open = accounts.filter((a) => !a.archived);
  const have = open.filter((a) => a.type !== 'credit');
  const owe = open.filter((a) => a.type === 'credit');
  const archived = accounts.filter((a) => a.archived);
  const sum = (list: AccountWithLocal[]) => list.reduce((total, a) => total + a.balance, 0);
  const unsynced = local.data?.unsyncedCount ?? 0;

  return (
    <Screen
      title="Accounts"
      contentClassName="gap-5"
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
        label="Net balance"
        value={local.data?.net}
        caption={
          <>
            <Text className="text-xs text-muted">Recorded money only, no planned items</Text>
            {unsynced ? (
              <Text className="text-xs text-muted">
                Includes {unsynced} change{unsynced === 1 ? '' : 's'} not synced yet
              </Text>
            ) : null}
          </>
        }
      />

      <View className="flex-row gap-2.5">
        <Button
          label="Transfer"
          variant="secondary"
          icon="arrow-left-right"
          className="flex-1"
          onPress={() => router.push('/quick-add?type=transfer')}
        />
        <Button
          label="Add account"
          variant="secondary"
          icon="plus"
          className="flex-1"
          onPress={() => setCreating(true)}
        />
      </View>

      {!local.loading && accounts.length === 0 ? (
        <EmptyState
          icon="wallet"
          title="No accounts yet"
          body="Add the places your money lives: cash, bank, e-wallet, card."
        />
      ) : null}

      <AccountGroup title="You have" total={sum(have)} accounts={have} onEdit={setEditing} />
      <AccountGroup title="You owe" total={-sum(owe)} accounts={owe} onEdit={setEditing} />
      <AccountGroup
        title="Archived"
        total={sum(archived)}
        accounts={archived}
        onEdit={setEditing}
      />

      <NewAccountSheet visible={creating} onClose={() => setCreating(false)} />
      {editing ? <EditAccountSheet account={editing} onClose={() => setEditing(null)} /> : null}
    </Screen>
  );
}
