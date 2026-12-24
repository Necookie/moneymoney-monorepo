import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { formatMoney } from '@/lib/format';
import type { AccountWithLocal } from '@/lib/sync/balances';
import { Icon } from '../Icon';
import { NewAccountForm } from '../NewAccountSheet';
import { Button, Divider, Sheet, Text } from '../ui';

/** "₱1,850.00", or "₱4,200.00 owed" on a credit card. */
export function balanceText(account: Pick<AccountWithLocal, 'type' | 'balance'>): string {
  return account.type === 'credit' && account.balance < 0
    ? `${formatMoney(-account.balance)} owed`
    : formatMoney(account.balance);
}

/** Open accounts with their balances. An archived one appears only if it is the current choice. */
export function AccountSheet({
  visible,
  onClose,
  title,
  accounts,
  value,
  onChange,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  accounts: AccountWithLocal[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const list = accounts.filter((a) => !a.archived || a.id === value);
  const close = () => {
    setAdding(false);
    onClose();
  };
  const pick = (id: string) => {
    onChange(id);
    close();
  };
  return (
    <Sheet visible={visible} onClose={close} title={adding ? 'New account' : title}>
      {adding ? (
        <NewAccountForm onCreated={pick} />
      ) : (
        <>
          <View>
            {list.map((a, i) => {
              const selected = a.id === value;
              return (
                <View key={a.id}>
                  {i > 0 ? <Divider /> : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => pick(a.id)}
                    className="min-h-14 flex-row items-center gap-3 active:opacity-60"
                  >
                    <View className="flex-1">
                      <Text weight={selected ? 'semibold' : 'medium'} numberOfLines={1}>
                        {a.name}
                      </Text>
                      <Text tabular className="text-xs text-muted">
                        {balanceText(a)}
                      </Text>
                    </View>
                    {selected ? <Icon name="check" size={20} strokeWidth={2} /> : null}
                  </Pressable>
                </View>
              );
            })}
            {list.length === 0 ? <Text className="py-2 text-muted">No accounts yet.</Text> : null}
          </View>
          <Button
            label="Add account"
            variant="secondary"
            icon="plus"
            onPress={() => setAdding(true)}
          />
        </>
      )}
    </Sheet>
  );
}
