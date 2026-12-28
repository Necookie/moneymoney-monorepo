import type { Account } from '@mm/api-client';
import type { AccountType } from '@mm/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import {
  accountValues,
  draftFromAccount,
  newAccountDraft,
  type AccountDraft,
} from '@/lib/accountDraft';
import { errorMessage, getApi } from '@/lib/api';
import { today } from '@/lib/format';
import { syncNow } from '@/lib/sync/runtime';
import { showToast } from '@/lib/toast';
import { DateField } from './pickers';
import { Button, Chip, ConfirmSheet, Field, Segmented, Sheet, Text } from './ui';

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
export function AccountForm({
  account,
  onSaved,
}: {
  /** Set to edit; the kind of account can't change afterwards. */
  account?: Account;
  onSaved: (id: string) => void;
}) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<AccountDraft>(() =>
    account ? draftFromAccount(account) : newAccountDraft(today()),
  );
  const set = (patch: Partial<AccountDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const save = useMutation({
    mutationFn: async () => {
      const values = accountValues(draft);
      return account
        ? getApi().accounts.update(account.id, values)
        : getApi().accounts.create({ ...values, type: draft.type });
    },
    onSuccess: async (saved) => {
      await syncNow({ force: true }).catch(() => undefined);
      await qc.invalidateQueries();
      onSaved(saved.id);
    },
  });
  const card = draft.type === 'credit';
  return (
    <>
      <Field
        label="Name"
        value={draft.name}
        onChangeText={(name) => set({ name })}
        placeholder="e.g. BPI Savings"
        maxLength={120}
      />
      {account ? null : (
        <View className="flex-row flex-wrap gap-x-2">
          {TYPES.map((t) => (
            <Chip
              key={t.value}
              label={t.label}
              selected={draft.type === t.value}
              onPress={() => set({ type: t.value })}
            />
          ))}
        </View>
      )}
      <Field
        label="Opening balance (₱)"
        value={draft.opening}
        onChangeText={(opening) => set({ opening })}
        keyboardType={card ? 'decimal-pad' : 'numbers-and-punctuation'}
        placeholder="0.00"
      />
      {card ? (
        <Segmented
          options={[
            { value: 'owe', label: 'I owe this' },
            { value: 'credit', label: 'Card is in credit' },
          ]}
          value={draft.owed}
          onChange={(owed) => set({ owed })}
        />
      ) : null}
      <DateField label="As of" value={draft.date} onChange={(date) => set({ date })} />
      {account ? (
        <Text className="text-xs text-muted">
          Changing the opening balance also changes today&apos;s balance.
        </Text>
      ) : null}
      {save.error ? (
        <Text className="text-sm text-negative">{errorMessage(save.error)}</Text>
      ) : null}
      <Button
        label={account ? 'Save changes' : 'Create account'}
        variant="primary"
        loading={save.isPending}
        onPress={() => save.mutate()}
      />
      <Text className="text-xs text-muted">
        {account ? 'Changing' : 'Creating'} accounts needs a connection.
      </Text>
    </>
  );
}

export function NewAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="New account">
      <AccountForm onSaved={onClose} />
    </Sheet>
  );
}

/** Edit, archive or delete one account. */
export function EditAccountSheet({ account, onClose }: { account: Account; onClose: () => void }) {
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const done = async (message: string) => {
    await syncNow({ force: true }).catch(() => undefined);
    await qc.invalidateQueries();
    onClose();
    showToast({ message });
  };
  const archive = useMutation({
    mutationFn: () => getApi().accounts.update(account.id, { archived: !account.archived }),
    onSuccess: () => done(account.archived ? 'Account restored' : 'Account archived'),
  });
  const remove = useMutation({
    mutationFn: () => getApi().accounts.remove(account.id),
    onSuccess: () => done('Account deleted'),
    onError: () => setConfirming(false),
  });
  const error = archive.error ?? remove.error;

  // One sheet at a time: two open modals don't stack on Android.
  if (confirming) {
    return (
      <ConfirmSheet
        visible
        title={`Delete ${account.name}?`}
        body="This can't be undone. An account with entries can't be deleted; archive it instead."
        confirmLabel="Delete account"
        cancelLabel="Keep it"
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setConfirming(false)}
      />
    );
  }
  return (
    <Sheet visible onClose={onClose} title={`Edit ${account.name}`}>
      <AccountForm
        account={account}
        onSaved={() => {
          onClose();
          showToast({ message: 'Account saved' });
        }}
      />
      {error ? <Text className="text-sm text-negative">{errorMessage(error)}</Text> : null}
      <Button
        label={account.archived ? 'Restore account' : 'Archive account'}
        variant="secondary"
        loading={archive.isPending}
        onPress={() => archive.mutate()}
      />
      <Button label="Delete account" variant="link" onPress={() => setConfirming(true)} />
    </Sheet>
  );
}
