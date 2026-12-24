import type { TransactionType } from '@mm/types';
import { addDays } from '@mm/finance-engine';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountSheet, balanceText } from '@/components/entry/AccountSheet';
import { CategorySheet, CategoryTiles } from '@/components/entry/CategoryPicker';
import { DateSheet } from '@/components/entry/DateSheet';
import { PanelInput, PanelRow, RowPanel, TransferPanel } from '@/components/entry/EntryRows';
import { Keypad } from '@/components/Keypad';
import { ScreenHeader } from '@/components/Screen';
import { Button, IconButton, Segmented, Text } from '@/components/ui';
import { useKeyboardVisible } from '@/hooks/useKeyboardVisible';
import { useLocalAccounts, useLocalCategories } from '@/hooks/useLocalData';
import { useLocalQuery } from '@/hooks/useLocalQuery';
import { formatAmountInput } from '@/lib/amountInput';
import {
  categoryKindOf,
  draftAmount,
  draftFields,
  draftProblem,
  newDraft,
  withAccount,
  withType,
  type EntryDraft,
} from '@/lib/entryDraft';
import { dayHeading, formatMoney, today, TYPE_LABEL } from '@/lib/format';
import { frequentCategories } from '@/lib/ledger';
import { addTransaction, getSyncRuntime, removeTransaction } from '@/lib/sync/runtime';
import { showToast } from '@/lib/toast';

const LAST_ACCOUNT = 'lastAccountId';
/** Window for "most used" categories. */
const FREQUENT_DAYS = 90;

const TYPES: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

type OpenSheet = 'category' | 'accountId' | 'counterAccountId' | 'date' | null;

/**
 * Fast entry: opens on the amount with the last-used account chosen, works fully offline.
 * Saving writes to SQLite and queues the change; the screen closes immediately.
 */
export default function AddScreen() {
  const { type: startType } = useLocalSearchParams<{ type?: string }>();
  const [draft, setDraft] = useState<EntryDraft>(() =>
    newDraft(startType === 'transfer' || startType === 'income' ? startType : 'expense', today()),
  );
  const [lastAccount, setLastAccount] = useState<string | null | undefined>(undefined);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyboardOpen = useKeyboardVisible();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const localAccounts = useLocalAccounts();
  const categories = useLocalCategories();
  const entries = useLocalQuery((s) => s.listTransactions(), []);

  const update = (patch: Partial<EntryDraft>) => {
    setError(null);
    setDraft((d) => ({ ...d, ...patch }));
  };

  useEffect(() => {
    getSyncRuntime()
      .then(({ storage }) => storage.getMeta(LAST_ACCOUNT))
      .then((id) => setLastAccount(id))
      .catch(() => setLastAccount(null));
  }, []);

  const accounts = useMemo(() => localAccounts.data?.accounts ?? [], [localAccounts.data]);
  useEffect(() => {
    // Start on the last-used account, or the first open one if that is gone or archived.
    if (lastAccount === undefined || !accounts.length) return;
    setDraft((d) => {
      if (d.accountId) return d;
      const open = accounts.filter((a) => !a.archived);
      const start = open.find((a) => a.id === lastAccount) ?? open[0];
      return start ? { ...d, accountId: start.id } : d;
    });
  }, [accounts, lastAccount]);

  const kind = categoryKindOf(draft.type);
  const kindCategories = useMemo(
    () => (categories.data ?? []).filter((c) => c.kind === kind && !c.archived),
    [categories.data, kind],
  );
  const frequent = useMemo(
    () => frequentCategories(entries.data ?? [], draft.type, addDays(today(), -FREQUENT_DAYS)),
    [entries.data, draft.type],
  );

  const account = accounts.find((a) => a.id === draft.accountId);
  const counterAccount = accounts.find((a) => a.id === draft.counterAccountId);
  const amount = draftAmount(draft);
  const transfer = draft.type === 'transfer';
  const hint = !account
    ? ' '
    : !transfer && account.id === lastAccount
      ? `Last used account: ${account.name}`
      : `${balanceText(account)} in ${account.name}`;

  const save = async () => {
    const problem = draftProblem(draft);
    if (problem) return setError(problem);
    setSaving(true);
    try {
      const saved = await addTransaction(draftFields(draft));
      const { storage } = await getSyncRuntime();
      await storage.setMeta(LAST_ACCOUNT, saved.accountId);
      showToast({
        message: `${TYPE_LABEL[draft.type]} saved`,
        action: { label: 'Undo', run: () => removeTransaction(saved.id) },
      });
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-canvas">
      <ScreenHeader
        title="Add"
        right={<IconButton icon="x" label="Close" onPress={() => router.back()} />}
      />
      <ScrollView
        ref={scroll}
        className="flex-1"
        contentContainerClassName="gap-3.5 px-4 pb-2"
        keyboardShouldPersistTaps="handled"
      >
        <Segmented
          options={TYPES}
          value={draft.type}
          onChange={(type) => {
            setError(null);
            setDraft((d) => withType(d, type));
          }}
        />

        <View className="items-center py-3">
          <View
            accessible
            accessibilityLabel={`Amount, ${amount ? formatMoney(amount) : 'empty'}`}
            className="flex-row items-center"
          >
            <Text
              weight="semibold"
              tabular
              className={`text-display ${amount ? 'text-ink' : 'text-muted'}`}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatAmountInput(draft.amount)}
            </Text>
            <View className="ml-1 bg-ink" style={{ width: 2, height: 32 }} />
          </View>
          <Text tabular className="text-xs text-muted" numberOfLines={1}>
            {hint}
          </Text>
        </View>

        {transfer ? (
          <TransferPanel
            from={account?.name ?? null}
            to={counterAccount?.name ?? null}
            onFrom={() => setSheet('accountId')}
            onTo={() => setSheet('counterAccountId')}
            onSwap={() =>
              update({ accountId: draft.counterAccountId, counterAccountId: draft.accountId })
            }
          />
        ) : (
          <CategoryTiles
            categories={kindCategories}
            frequent={frequent}
            value={draft.categoryId}
            onChange={(categoryId) => update({ categoryId })}
            onMore={() => setSheet('category')}
          />
        )}

        <RowPanel>
          {transfer ? null : (
            <PanelRow
              icon="wallet"
              label="Account"
              value={account?.name ?? null}
              placeholder="Choose"
              onPress={() => setSheet('accountId')}
            />
          )}
          <PanelRow
            icon="calendar"
            label="Date"
            value={dayHeading(draft.date)}
            onPress={() => setSheet('date')}
          />
          <PanelInput
            icon="note"
            label="Description"
            value={draft.description}
            onChangeText={(description) => update({ description })}
            placeholder="Add"
            maxLength={200}
            returnKeyType="done"
            onFocus={() => setTimeout(() => scroll.current?.scrollToEnd(), 250)}
          />
        </RowPanel>
      </ScrollView>

      <View className="gap-2 px-4 pb-3">
        {keyboardOpen ? null : (
          <Keypad value={draft.amount} onChange={(value) => update({ amount: value })} />
        )}
        {error ? (
          <Text accessibilityRole="alert" className="text-center text-xs text-negative">
            {error}
          </Text>
        ) : null}
        <Button
          label={amount ? `Save ${TYPE_LABEL[draft.type].toLowerCase()}` : 'Enter an amount'}
          disabled={!amount}
          loading={saving}
          onPress={save}
        />
      </View>

      <CategorySheet
        visible={sheet === 'category'}
        onClose={() => setSheet(null)}
        categories={kindCategories}
        kind={kind}
        value={draft.categoryId}
        onChange={(categoryId) => update({ categoryId })}
      />
      <AccountSheet
        visible={sheet === 'accountId' || sheet === 'counterAccountId'}
        onClose={() => setSheet(null)}
        title={
          !transfer ? 'Account' : sheet === 'counterAccountId' ? 'Transfer to' : 'Transfer from'
        }
        accounts={accounts}
        value={sheet === 'counterAccountId' ? draft.counterAccountId : draft.accountId}
        onChange={(id) => {
          setError(null);
          const side = sheet === 'counterAccountId' ? 'counterAccountId' : 'accountId';
          setDraft((d) => withAccount(d, side, id));
        }}
      />
      <DateSheet
        visible={sheet === 'date'}
        onClose={() => setSheet(null)}
        value={draft.date}
        onChange={(date) => update({ date })}
      />
    </SafeAreaView>
  );
}
