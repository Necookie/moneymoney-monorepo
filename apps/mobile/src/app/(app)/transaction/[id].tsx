import type { TransactionType } from '@mm/types';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AiBadge } from '@/components/AiBadge';
import { AccountSheet } from '@/components/entry/AccountSheet';
import { CategorySheet } from '@/components/entry/CategoryPicker';
import { DateSheet } from '@/components/entry/DateSheet';
import { PanelInput, PanelRow, RowPanel } from '@/components/entry/EntryRows';
import { Keypad } from '@/components/Keypad';
import { Screen, ScreenHeader } from '@/components/Screen';
import { displayAmount, entryTitle } from '@/components/TransactionRow';
import {
  Banner,
  Button,
  Card,
  ConfirmSheet,
  EmptyState,
  IconButton,
  Segmented,
  Sheet,
  SmallButton,
  Text,
} from '@/components/ui';
import { useLocalAccounts, useLocalCategories } from '@/hooks/useLocalData';
import { useLocalQuery } from '@/hooks/useLocalQuery';
import { isAiEntry } from '@/lib/aiEntries';
import { formatAmountInput } from '@/lib/amountInput';
import { categoryIcon } from '@/lib/entryIcons';
import { config } from '@/lib/config';
import {
  categoryKindOf,
  draftAmount,
  draftChanged,
  draftFields,
  draftFrom,
  draftProblem,
  withAccount,
  withType,
  type EntryDraft,
} from '@/lib/entryDraft';
import { addedText, deleteEffect } from '@/lib/entryText';
import { formatDate, formatMoney, today, TYPE_LABEL, weekdayDate } from '@/lib/format';
import { pickFields } from '@/lib/sync/mutations';
import {
  addTransaction,
  discardTransactionChanges,
  editTransaction,
  removeTransaction,
  retryTransaction,
  useSyncStatus,
} from '@/lib/sync/runtime';
import type { LocalTransaction } from '@/lib/sync/types';
import { showToast } from '@/lib/toast';

type OpenSheet =
  'amount' | 'category' | 'accountId' | 'counterAccountId' | 'date' | 'delete' | null;

/** Whether the entry has reached the server, when it hasn't. */
function SyncBanner({ tx, onDiscarded }: { tx: LocalTransaction; onDiscarded: () => void }) {
  const status = useSyncStatus();
  const ops = useLocalQuery(
    async (s) => (await s.listOutbox()).filter((o) => o.entityId === tx.id),
    [tx.id],
  );
  if (tx.syncState === 'pending') {
    const lastError = ops.data?.find((o) => o.lastError)?.lastError;
    return (
      <Banner
        icon="cloud-upload"
        title={tx.deletedAt ? 'Deletion not synced yet' : 'Saved on this phone, not synced yet'}
        body={
          status.online
            ? `Waiting for the server to confirm.${lastError ? ` Last attempt: ${lastError}` : ''}`
            : "You're offline. It will sync by itself when you're back online."
        }
      />
    );
  }
  if (tx.syncState === 'failed') {
    return (
      <Banner
        tone="negative"
        icon="circle-alert"
        title="The server refused this change"
        body={`${tx.syncError ?? 'Unknown reason'}. Fix it and save, try again, or discard it.`}
        action={
          <>
            <SmallButton label="Try again" onSoft onPress={() => retryTransaction(tx.id)} />
            <SmallButton
              label="Discard"
              onSoft
              onPress={async () => {
                await discardTransactionChanges(tx.id);
                onDiscarded();
              }}
            />
          </>
        }
      />
    );
  }
  return null;
}

export default function EditEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tx = useLocalQuery((s) => s.getTransaction(id), [id]);
  // Undoing an entry that never synced removes its row at once. Keep the last copy so the form
  // stays up until it has closed itself.
  const [last, setLast] = useState<LocalTransaction | null>(null);
  if (tx.data && tx.data !== last) setLast(tx.data);
  if (last) return <EditEntry key={id} tx={last} />;
  return (
    <Screen title="Edit entry" close>
      {tx.loading ? null : (
        <EmptyState
          icon="receipt"
          title="Not on this phone"
          body="It may have been deleted, or not synced yet."
        />
      )}
    </Screen>
  );
}

function EditEntry({ tx }: { tx: LocalTransaction }) {
  const accounts = useLocalAccounts().data?.accounts ?? [];
  const categories = useLocalCategories().data ?? [];

  // A sync can refresh `tx` while the form is open; what the user is typing stays.
  const [original] = useState<EntryDraft>(() => draftFrom(tx));
  const [draft, setDraft] = useState<EntryDraft>(original);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Leaving with unsaved changes asks first, whichever way the user leaves (button, gesture,
  // system back). Saving and deleting set `done`, which lifts the guard and then closes.
  const [done, setDone] = useState(false);
  const [asking, setAsking] = useState(false);
  const blocked = useRef<(() => void) | null>(null);
  const changed = draftChanged(draft, original);
  usePreventRemove(changed && !done, ({ repeat }) => {
    blocked.current = repeat;
    setAsking(true);
  });
  useEffect(() => {
    if (!done) return;
    if (blocked.current) blocked.current();
    else router.back();
  }, [done]);

  const editable = tx.type !== 'adjustment' && !tx.deletedAt;
  const transfer = draft.type === 'transfer';
  const nameOf = (accountId: string | null) =>
    accounts.find((a) => a.id === accountId)?.name ?? null;
  const category = categories.find((c) => c.id === draft.categoryId);
  const kind = categoryKindOf(draft.type);
  const title = entryTitle(
    tx,
    categories.find((c) => c.id === tx.categoryId),
  );

  const typeOptions: { value: TransactionType; label: string }[] = [
    { value: 'expense', label: 'Expense' },
    { value: 'income', label: 'Income' },
    { value: 'transfer', label: 'Transfer' },
    // Offered only on an entry that already is one.
    ...(original.type === 'refund' ? [{ value: 'refund' as const, label: 'Refund' }] : []),
  ];
  const sign = draft.type === 'expense' ? '−' : transfer ? '' : '+';

  const update = (patch: Partial<EntryDraft>) => {
    setError(null);
    setDraft((d) => ({ ...d, ...patch }));
  };

  /** Run a write, then close. Failures stay on the screen. */
  const finish = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
      setSheet(null);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setSheet(null);
      setBusy(false);
    }
  };

  const save = () => {
    const problem = draftProblem(draft);
    if (problem) return setError(problem);
    void finish(() => editTransaction(tx.id, draftFields(draft)));
  };

  const undoAi = () =>
    finish(async () => {
      await removeTransaction(tx.id);
      showToast({
        message: `${title} removed`,
        action: {
          label: 'Put back',
          run: async () => {
            await addTransaction(pickFields(tx));
          },
        },
      });
    });

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-canvas">
      <ScreenHeader
        title="Edit entry"
        right={<IconButton icon="x" label="Close" onPress={() => router.back()} />}
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-3.5 px-4 pb-4"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {editable ? (
          <Segmented
            options={typeOptions}
            value={draft.type}
            onChange={(type) => {
              setError(null);
              setDraft((d) => withType(d, type));
            }}
          />
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Edit amount, ${sign}${formatMoney(draftAmount(draft))}`}
          disabled={!editable}
          onPress={() => setSheet('amount')}
          className="items-center justify-center active:opacity-60"
          style={{ height: 60 }}
        >
          <Text weight="semibold" tabular className="text-4xl" numberOfLines={1}>
            {editable ? `${sign}${formatMoney(draftAmount(draft))}` : displayAmount(tx).text}
          </Text>
        </Pressable>

        {isAiEntry(tx) && !tx.deletedAt ? (
          <Card soft className="flex-row items-center gap-2 py-0 pr-2.5">
            <AiBadge />
            <Text className="flex-1" numberOfLines={1}>
              {addedText(tx.createdAt, today(), config.timeZone)}
            </Text>
            <SmallButton label="Undo" onSoft disabled={busy} onPress={undoAi} />
          </Card>
        ) : null}

        <SyncBanner tx={tx} onDiscarded={() => setDone(true)} />

        {editable ? (
          <RowPanel>
            <PanelInput
              stacked
              icon="tag"
              label="Description"
              value={draft.description}
              onChangeText={(description) => update({ description })}
              placeholder="None"
              maxLength={200}
              returnKeyType="done"
            />
            {transfer ? null : (
              <PanelRow
                stacked
                icon={categoryIcon(category)}
                label="Category"
                value={category?.name ?? null}
                placeholder="None"
                onPress={() => setSheet('category')}
              />
            )}
            <PanelRow
              stacked
              icon="wallet"
              label={transfer ? 'From' : 'Account'}
              value={nameOf(draft.accountId)}
              placeholder="Choose account"
              onPress={() => setSheet('accountId')}
            />
            {transfer ? (
              <PanelRow
                stacked
                icon="arrow-left-right"
                label="To"
                value={nameOf(draft.counterAccountId)}
                placeholder="Choose account"
                onPress={() => setSheet('counterAccountId')}
              />
            ) : null}
            <PanelRow
              stacked
              icon="calendar"
              label="Date"
              value={weekdayDate(draft.date)}
              onPress={() => setSheet('date')}
            />
            <PanelInput
              stacked
              icon="note"
              label="Note"
              value={draft.notes}
              onChangeText={(notes) => update({ notes })}
              placeholder="None"
              multiline
              scrollEnabled={false}
              maxLength={2000}
            />
          </RowPanel>
        ) : (
          <RowPanel>
            <PanelRow stacked icon="tag" label="Kind" value={TYPE_LABEL[tx.type]} />
            <PanelRow stacked icon="wallet" label="Account" value={nameOf(tx.accountId)} />
            <PanelRow stacked icon="calendar" label="Date" value={weekdayDate(tx.occurredOn)} />
            {tx.notes ? <PanelRow stacked icon="note" label="Note" value={tx.notes} /> : null}
          </RowPanel>
        )}
        {tx.scheduledEventId ? (
          <Text className="text-center text-xs text-muted">
            From your calendar
            {tx.occurrenceDate ? `, planned for ${formatDate(tx.occurrenceDate)}` : ''}
          </Text>
        ) : null}
        {tx.type === 'adjustment' ? (
          <Text className="text-center text-xs text-muted">
            Balance adjustments can be edited on the web app.
          </Text>
        ) : null}
      </ScrollView>

      {tx.deletedAt ? null : (
        <View className="gap-1 px-4 pb-3">
          {error ? (
            <Text accessibilityRole="alert" className="text-center text-xs text-negative">
              {error}
            </Text>
          ) : null}
          <Button
            label="Delete entry"
            variant="link"
            disabled={busy}
            onPress={() => setSheet('delete')}
          />
          {editable ? (
            <Button
              label="Save changes"
              loading={busy}
              disabled={!changed && tx.syncState !== 'failed'}
              onPress={save}
            />
          ) : null}
        </View>
      )}

      <Sheet visible={sheet === 'amount'} onClose={() => setSheet(null)} title="Amount">
        <Text weight="semibold" tabular className="py-2 text-center text-display" numberOfLines={1}>
          {formatAmountInput(draft.amount)}
        </Text>
        <Keypad value={draft.amount} onChange={(amount) => update({ amount })} />
        <Button label="Done" disabled={!draftAmount(draft)} onPress={() => setSheet(null)} />
      </Sheet>
      <CategorySheet
        visible={sheet === 'category'}
        onClose={() => setSheet(null)}
        categories={categories.filter((c) => c.kind === kind && !c.archived)}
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
        onChange={(accountId) => {
          setError(null);
          const side = sheet === 'counterAccountId' ? 'counterAccountId' : 'accountId';
          setDraft((d) => withAccount(d, side, accountId));
        }}
      />
      <DateSheet
        visible={sheet === 'date'}
        onClose={() => setSheet(null)}
        value={draft.date}
        onChange={(date) => update({ date })}
      />
      <ConfirmSheet
        visible={sheet === 'delete'}
        title="Delete this entry?"
        body={deleteEffect(
          tx,
          nameOf(tx.accountId) ?? 'account',
          nameOf(tx.counterAccountId) ?? 'the other account',
        )}
        confirmLabel="Delete entry"
        cancelLabel="Keep it"
        busy={busy}
        onConfirm={() => void finish(() => removeTransaction(tx.id))}
        onCancel={() => setSheet(null)}
      />
      <ConfirmSheet
        visible={asking}
        title="Discard your changes?"
        body="This entry goes back to how it was."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        tone="neutral"
        onConfirm={() => {
          setAsking(false);
          setDone(true);
        }}
        onCancel={() => {
          blocked.current = null;
          setAsking(false);
        }}
      />
    </SafeAreaView>
  );
}
