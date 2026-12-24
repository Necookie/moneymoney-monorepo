import type { AccountType } from '@mm/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { errorMessage, getApi } from '@/lib/api';
import { today, tryParseMoney } from '@/lib/format';
import { syncNow } from '@/lib/sync/runtime';
import { DateField } from './pickers';
import { Button, Chip, Field, Segmented, Sheet, Text } from './ui';

const TYPES: { value: AccountType; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
  { value: 'ewallet', label: 'E-wallet' },
  { value: 'savings', label: 'Savings' },
  { value: 'credit', label: 'Credit card' },
];
export const ACCOUNT_TYPE_LABEL = Object.fromEntries(
  TYPES.map((t) => [t.value, t.label]),
) as Record<AccountType, string>;

/** The form on its own, for sheets that already show something else. */
export function NewAccountForm({ onCreated }: { onCreated: (id: string) => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [opening, setOpening] = useState('');
  const [owed, setOwed] = useState<'owe' | 'credit'>('owe');
  const [date, setDate] = useState(today());
  const create = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error('Name the account.');
      const value = opening.trim() ? tryParseMoney(opening) : 0;
      if (value === null || value < 0) throw new Error('Opening balance is not a valid amount.');
      // Credit balances are stored signed: owing money is negative.
      const signed = type === 'credit' && owed === 'owe' ? -value : value;
      return getApi().accounts.create({
        name: name.trim(),
        type,
        openingBalance: signed,
        openingDate: date,
      });
    },
    onSuccess: async (account) => {
      await syncNow({ force: true }).catch(() => undefined);
      await qc.invalidateQueries();
      onCreated(account.id);
    },
  });
  return (
    <>
      <Field
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. BPI Savings"
        maxLength={120}
      />
      <View className="flex-row flex-wrap gap-x-2">
        {TYPES.map((t) => (
          <Chip
            key={t.value}
            label={t.label}
            selected={type === t.value}
            onPress={() => setType(t.value)}
          />
        ))}
      </View>
      <Field
        label={type === 'credit' ? 'Current balance (₱)' : 'Opening balance (₱)'}
        value={opening}
        onChangeText={setOpening}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />
      {type === 'credit' ? (
        <Segmented
          options={[
            { value: 'owe', label: 'I owe this' },
            { value: 'credit', label: 'Card is in credit' },
          ]}
          value={owed}
          onChange={setOwed}
        />
      ) : null}
      <DateField label="As of" value={date} onChange={setDate} />
      {create.error ? (
        <Text className="text-sm text-negative">{errorMessage(create.error)}</Text>
      ) : null}
      <Button
        label="Create account"
        variant="primary"
        loading={create.isPending}
        onPress={() => create.mutate()}
      />
      <Text className="text-xs text-muted">Creating accounts needs a connection.</Text>
    </>
  );
}

export function NewAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="New account">
      <NewAccountForm onCreated={onClose} />
    </Sheet>
  );
}
