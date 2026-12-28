import type { ScheduledEvent } from '@mm/api-client';
import type { EventKind, RecurrenceFrequency } from '@mm/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AccountChips, CategoryChips, DateField } from '@/components/pickers';
import { FeatureGate } from '@/components/FeatureDisabled';
import { ScreenHeader } from '@/components/Screen';
import {
  Button,
  Chip,
  ErrorCard,
  Field,
  IconButton,
  Label,
  Row,
  Segmented,
  Skeleton,
  Text,
} from '@/components/ui';
import { useLocalAccounts, useLocalCategories } from '@/hooks/useLocalData';
import { errorMessage, getApi } from '@/lib/api';
import { today, tryParseMoney } from '@/lib/format';
import {
  draftFromEvent,
  newPlannedDraft,
  plannedBody,
  withDirection,
  withKind,
  type PlannedDraft,
} from '@/lib/plannedItem';
import { syncNow } from '@/lib/sync/runtime';
import { showToast } from '@/lib/toast';

const OUT_KINDS: { value: EventKind; label: string }[] = [
  { value: 'bill', label: 'Bill' },
  { value: 'expense', label: 'Expense' },
  { value: 'purchase', label: 'Purchase' },
];
const IN_KINDS: { value: EventKind; label: string }[] = [
  { value: 'salary', label: 'Salary' },
  { value: 'contract', label: 'Contract' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'income', label: 'Other income' },
];
const FREQS: { value: RecurrenceFrequency; label: string }[] = [
  { value: 'none', label: 'Once' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every 2 weeks' },
  { value: 'semimonthly', label: 'Twice a month' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

/**
 * Add a planned item, or edit one with `?id=`: one-off or recurring, salary twice a month,
 * contracts with an end date. `name`, `amount`, `date`, `account` and `installments` fill in a
 * purchase that was just checked.
 */
export default function PlannedItemScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
    amount?: string;
    date?: string;
    account?: string;
    installments?: string;
  }>();
  return (
    <FeatureGate
      feature="calendar"
      title="Plan item"
      featureName="Calendar"
      description="Turn on Calendar in Settings to plan bills, salary and other schedules."
    >
      {params.id ? (
        <EditPlannedItem id={params.id} />
      ) : (
        <PlannedItemForm
          initial={
            params.amount
              ? {
                  ...withKind(newPlannedDraft(params.date || today()), 'purchase'),
                  name: params.name ?? '',
                  amount: params.amount,
                  accountId: params.account || null,
                  installments: params.installments ?? '',
                }
              : newPlannedDraft(today())
          }
        />
      )}
    </FeatureGate>
  );
}

function EditPlannedItem({ id }: { id: string }) {
  // Always the server's copy: saving over a stale one would undo changes made elsewhere.
  const event = useQuery({
    queryKey: ['planned-item', id],
    queryFn: () => getApi().planner.get(id),
    gcTime: 0,
  });
  if (event.data)
    return <PlannedItemForm initial={draftFromEvent(event.data)} event={event.data} />;
  return (
    <Frame title="Edit planned item">
      {event.isError ? (
        <ErrorCard message={errorMessage(event.error)} onRetry={() => event.refetch()} />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </Frame>
  );
}

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-canvas">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenHeader
          title={title}
          right={<IconButton icon="x" label="Close" onPress={() => router.back()} />}
        />
        <ScrollView
          contentContainerClassName="gap-4 px-4 pb-6 pt-2"
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PlannedItemForm({ initial, event }: { initial: PlannedDraft; event?: ScheduledEvent }) {
  const qc = useQueryClient();
  const accounts = useLocalAccounts();
  const categories = useLocalCategories();
  const [draft, setDraft] = useState(initial);
  const set = (patch: Partial<PlannedDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const { direction, kind, frequency, accountId } = draft;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const payments = event?.recurrence.count;

  const save = async () => {
    setError(null);
    try {
      const body = plannedBody(draft, event);
      setBusy(true);
      if (event) await getApi().planner.update(event.id, body);
      else await getApi().planner.create(body);
      await syncNow({ force: true }).catch(() => undefined);
      await qc.invalidateQueries();
      router.back();
      showToast({ message: event ? 'Planned item saved' : 'Added to your plan' });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Frame title={event ? 'Edit planned item' : 'Plan item'}>
      <Segmented
        options={[
          { value: 'outflow', label: 'Money out' },
          { value: 'inflow', label: 'Money in' },
        ]}
        value={direction}
        onChange={(d) => setDraft((prev) => withDirection(prev, d))}
      />
      <View className="flex-row flex-wrap gap-x-2">
        {(direction === 'inflow' ? IN_KINDS : OUT_KINDS).map((k) => (
          <Chip
            key={k.value}
            label={k.label}
            selected={kind === k.value}
            onPress={() => setDraft((prev) => withKind(prev, k.value))}
          />
        ))}
      </View>
      <Field
        label="Name"
        value={draft.name}
        onChangeText={(name) => set({ name })}
        placeholder={direction === 'inflow' ? 'e.g. Salary' : 'e.g. Meralco'}
        maxLength={120}
      />
      <Field
        label="Amount (₱)"
        value={draft.amount}
        onChangeText={(amount) => set({ amount })}
        keyboardType="decimal-pad"
        placeholder="0.00"
        error={
          draft.amount && tryParseMoney(draft.amount) === null
            ? 'Use digits with up to 2 decimals'
            : null
        }
      />
      {direction === 'inflow' ? (
        <View className="gap-1.5">
          <Label>How sure is it?</Label>
          <Segmented
            options={[
              { value: 'confirmed', label: 'Confirmed' },
              { value: 'likely', label: 'Likely' },
              { value: 'uncertain', label: 'Uncertain' },
            ]}
            value={draft.confidence}
            onChange={(confidence) => set({ confidence })}
          />
          <Text className="text-xs text-muted">
            Only confirmed income counts toward Safe to spend. Likely and uncertain income only
            shows in projections.
          </Text>
        </View>
      ) : null}
      <DateField
        label={frequency === 'none' ? 'Date' : 'Starts'}
        value={draft.startDate}
        onChange={(startDate) => set({ startDate })}
        quick="future"
      />
      <View className="gap-1.5">
        <Label>Repeats</Label>
        <View className="flex-row flex-wrap gap-x-2">
          {FREQS.map((f) => (
            <Chip
              key={f.value}
              label={f.label}
              selected={frequency === f.value}
              onPress={() => set({ frequency: f.value })}
            />
          ))}
        </View>
      </View>
      {frequency === 'semimonthly' ? (
        <Row className="gap-3">
          <Field
            className="flex-1"
            label="First day"
            value={draft.day1}
            onChangeText={(day1) => set({ day1 })}
            keyboardType="number-pad"
            maxLength={2}
          />
          <Field
            className="flex-1"
            label="Second day"
            value={draft.day2}
            onChangeText={(day2) => set({ day2 })}
            keyboardType="number-pad"
            maxLength={2}
            hint="30/31 = last day"
          />
        </Row>
      ) : null}
      {frequency !== 'none' ? (
        <View className="gap-2">
          <Row className="flex-wrap gap-x-2">
            <Chip
              label={payments ? `After ${payments} payments` : 'No end date'}
              selected={!draft.hasEnd}
              onPress={() => set({ hasEnd: false })}
            />
            <Chip
              label="Ends on a date"
              selected={draft.hasEnd}
              onPress={() => set({ hasEnd: true })}
            />
          </Row>
          {draft.hasEnd ? (
            <DateField
              label="Ends"
              value={draft.endDate}
              onChange={(endDate) => set({ endDate })}
              minDate={draft.startDate}
              quick="none"
            />
          ) : null}
        </View>
      ) : null}
      {kind === 'purchase' ? (
        <Field
          label="Installments (optional)"
          value={draft.installments}
          onChangeText={(installments) => set({ installments })}
          keyboardType="number-pad"
          hint="Split into monthly payments, e.g. 12"
          maxLength={3}
        />
      ) : null}
      <View className="gap-1.5">
        <Label>Account (optional)</Label>
        <AccountChips
          accounts={accounts.data?.accounts ?? []}
          value={accountId}
          onChange={(id) => set({ accountId: id === accountId ? null : id })}
        />
      </View>
      <View className="gap-1.5">
        <Label>Category (optional)</Label>
        <CategoryChips
          categories={categories.data ?? []}
          kind={direction === 'inflow' ? 'income' : 'expense'}
          value={draft.categoryId}
          onChange={(categoryId) => set({ categoryId })}
        />
      </View>
      <Text className="text-xs text-muted">
        Planned items affect projections only. Your balance changes when you mark them paid.
      </Text>
      {error ? <Text className="text-sm text-negative">{error}</Text> : null}
      <Button
        label={event ? 'Save changes' : 'Add to plan'}
        variant="primary"
        loading={busy}
        onPress={save}
      />
    </Frame>
  );
}
