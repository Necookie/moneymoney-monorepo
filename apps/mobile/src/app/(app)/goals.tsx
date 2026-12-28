import type { Goal } from '@mm/api-client';
import { toDecimalString } from '@mm/finance-engine';
import type { GoalKind } from '@mm/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { DateField } from '@/components/pickers';
import { Screen } from '@/components/Screen';
import {
  Banner,
  Button,
  Card,
  Chip,
  ConfirmSheet,
  EmptyState,
  ErrorCard,
  Field,
  ListRow,
  Money,
  ProgressBar,
  Row,
  SectionTitle,
  Segmented,
  Sheet,
  Skeleton,
  SmallButton,
  Text,
} from '@/components/ui';
import { FeatureGate } from '@/components/FeatureDisabled';
import { useCachedQuery } from '@/hooks/useCachedQuery';
import { errorMessage, getApi } from '@/lib/api';
import { formatDate, formatMoney, percent, today, tryParseMoney } from '@/lib/format';
import { showToast } from '@/lib/toast';

const KINDS: { value: GoalKind; label: string }[] = [
  { value: 'emergency', label: 'Emergency fund' },
  { value: 'investment', label: 'Investment' },
  { value: 'vehicle', label: 'Vehicle' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'travel', label: 'Travel' },
  { value: 'custom', label: 'Other' },
];

function useRefreshGoals() {
  const qc = useQueryClient();
  return async () => {
    await qc.invalidateQueries({ queryKey: ['goals'] });
    await qc.invalidateQueries({ queryKey: ['goal-allocations'] });
    await qc.invalidateQueries({ queryKey: ['dashboard'] });
  };
}

type GoalMode = 'allocate' | 'history' | 'edit' | 'delete';

/** Everything about one goal: set money aside, look back, edit, archive or delete. */
function GoalSheet({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const [mode, setMode] = useState<GoalMode>('allocate');
  const refresh = useRefreshGoals();
  const finish = async (message: string) => {
    await refresh();
    onClose();
    showToast({ message });
  };
  const archive = useMutation({
    mutationFn: () => getApi().goals.update(goal.id, { archived: !goal.archived }),
    onSuccess: () => finish(goal.archived ? 'Goal restored' : 'Goal archived'),
  });
  const remove = useMutation({
    mutationFn: () => getApi().goals.remove(goal.id),
    onSuccess: () => finish('Goal deleted'),
    onError: () => setMode('edit'),
  });
  const error = archive.error ?? remove.error;

  if (mode === 'delete') {
    return (
      <ConfirmSheet
        visible
        title={`Delete ${goal.name}?`}
        body="Its history of money set aside is deleted too. Your accounts and transactions don't change."
        confirmLabel="Delete goal"
        cancelLabel="Keep it"
        busy={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setMode('edit')}
      />
    );
  }
  return (
    <Sheet visible onClose={onClose} title={goal.name}>
      <Segmented
        options={[
          { value: 'allocate', label: 'Set aside' },
          { value: 'history', label: 'History' },
          { value: 'edit', label: 'Edit' },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'allocate' ? (
        <AllocateForm goal={goal} onSaved={() => finish('Goal updated')} />
      ) : mode === 'history' ? (
        <GoalHistory goal={goal} />
      ) : (
        <>
          <GoalForm goal={goal} onSaved={() => finish('Goal saved')} />
          {error ? <Text className="text-sm text-negative">{errorMessage(error)}</Text> : null}
          <Button
            label={goal.archived ? 'Restore goal' : 'Archive goal'}
            variant="secondary"
            loading={archive.isPending}
            onPress={() => archive.mutate()}
          />
          <Button label="Delete goal" variant="link" onPress={() => setMode('delete')} />
        </>
      )}
    </Sheet>
  );
}

function AllocateForm({ goal, onSaved }: { goal: Goal; onSaved: () => void }) {
  const [direction, setDirection] = useState<'add' | 'withdraw'>('add');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today());
  const allocate = useMutation({
    mutationFn: async () => {
      const value = tryParseMoney(amount);
      if (!value || value <= 0) throw new Error('Enter an amount greater than zero.');
      return getApi().goals.allocate(goal.id, {
        amount: direction === 'add' ? value : -value,
        allocatedOn: date,
        note: note.trim() || null,
      });
    },
    onSuccess: onSaved,
  });
  return (
    <>
      <Row className="gap-2">
        <Chip label="Put in" selected={direction === 'add'} onPress={() => setDirection('add')} />
        <Chip
          label="Take out"
          selected={direction === 'withdraw'}
          onPress={() => setDirection('withdraw')}
        />
      </Row>
      <Field
        label="Amount (₱)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0.00"
      />
      <DateField value={date} onChange={setDate} />
      <Field label="Note (optional)" value={note} onChangeText={setNote} maxLength={200} />
      <Text className="text-xs text-muted">
        This only marks money for the goal. Nothing moves between your accounts.
      </Text>
      {allocate.error ? (
        <Text className="text-sm text-negative">{errorMessage(allocate.error)}</Text>
      ) : null}
      <Button
        label={direction === 'add' ? 'Set aside' : 'Take out'}
        variant="primary"
        loading={allocate.isPending}
        onPress={() => allocate.mutate()}
      />
    </>
  );
}

function GoalHistory({ goal }: { goal: Goal }) {
  const refresh = useRefreshGoals();
  const history = useCachedQuery(['goal-allocations', goal.id], () =>
    getApi().goals.allocations(goal.id),
  );
  const remove = useMutation({
    mutationFn: (id: string) => getApi().goals.removeAllocation(goal.id, id),
    onSuccess: refresh,
  });
  if (history.isError && !history.data) {
    return (
      <ErrorCard message={errorMessage(history.error)} onRetry={() => void history.refetch()} />
    );
  }
  if (!history.data) return <Skeleton className="h-24 w-full" />;
  if (!history.data.data.length) {
    return <Text className="py-4 text-center text-muted">No money set aside yet.</Text>;
  }
  return (
    <View>
      {remove.error ? (
        <Text className="text-sm text-negative">{errorMessage(remove.error)}</Text>
      ) : null}
      {history.data.data.map((a) => (
        <Row key={a.id} className="min-h-14 gap-3">
          <View className="flex-1">
            <Text weight="medium">{a.amount > 0 ? 'Put in' : 'Taken out'}</Text>
            <Text className="text-xs text-muted" numberOfLines={1}>
              {[formatDate(a.allocatedOn), a.note].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <Money value={a.amount} signed />
          <SmallButton
            label="Remove"
            accessibilityLabel={`Remove ${formatMoney(a.amount)} from ${formatDate(a.allocatedOn)}`}
            disabled={remove.isPending}
            onPress={() => remove.mutate(a.id)}
          />
        </Row>
      ))}
    </View>
  );
}

function GoalForm({ goal, onSaved }: { goal?: Goal; onSaved: () => void }) {
  const [name, setName] = useState(goal?.name ?? '');
  const [kind, setKind] = useState<GoalKind>(goal?.kind ?? 'emergency');
  const [target, setTarget] = useState(goal ? toDecimalString(goal.targetAmount) : '');
  const [monthly, setMonthly] = useState(
    goal?.monthlyContribution ? toDecimalString(goal.monthlyContribution) : '',
  );
  const [hasDate, setHasDate] = useState(!!goal?.targetDate);
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? today());
  const save = useMutation({
    mutationFn: async () => {
      const t = tryParseMoney(target);
      const m = monthly.trim() ? tryParseMoney(monthly) : null;
      if (!name.trim()) throw new Error('Give the goal a name.');
      if (!t || t <= 0) throw new Error('Enter a target amount.');
      if (monthly.trim() && (m === null || m < 0))
        throw new Error('Monthly contribution is not a valid amount.');
      const body = {
        name: name.trim(),
        kind,
        targetAmount: t,
        monthlyContribution: m,
        targetDate: hasDate ? targetDate : null,
      };
      return goal ? getApi().goals.update(goal.id, body) : getApi().goals.create(body);
    },
    onSuccess: onSaved,
  });
  return (
    <>
      <Field label="Name" value={name} onChangeText={setName} maxLength={120} />
      <View className="flex-row flex-wrap gap-x-2">
        {KINDS.map((k) => (
          <Chip
            key={k.value}
            label={k.label}
            selected={kind === k.value}
            onPress={() => setKind(k.value)}
          />
        ))}
      </View>
      <Field
        label="Target (₱)"
        value={target}
        onChangeText={setTarget}
        keyboardType="decimal-pad"
      />
      <Field
        label="Monthly contribution (₱, optional)"
        value={monthly}
        onChangeText={setMonthly}
        keyboardType="decimal-pad"
      />
      <Row className="gap-2">
        <Chip label="No deadline" selected={!hasDate} onPress={() => setHasDate(false)} />
        <Chip label="Target date" selected={hasDate} onPress={() => setHasDate(true)} />
      </Row>
      {hasDate ? (
        <DateField
          label="Target date"
          value={targetDate}
          onChange={setTargetDate}
          minDate={today()}
          quick="none"
        />
      ) : null}
      {save.error ? (
        <Text className="text-sm text-negative">{errorMessage(save.error)}</Text>
      ) : null}
      <Button
        label={goal ? 'Save changes' : 'Create goal'}
        variant="primary"
        loading={save.isPending}
        onPress={() => save.mutate()}
      />
    </>
  );
}

function NewGoalSheet({ onClose }: { onClose: () => void }) {
  const refresh = useRefreshGoals();
  return (
    <Sheet visible onClose={onClose} title="New goal">
      <GoalForm
        onSaved={async () => {
          await refresh();
          onClose();
        }}
      />
    </Sheet>
  );
}

export default function GoalsScreen() {
  return (
    <FeatureGate
      feature="goals"
      title="Goals"
      featureName="Goals"
      description="Turn on Goals in Settings to set savings targets and track emergency reserves."
    >
      <GoalsContent />
    </FeatureGate>
  );
}

function GoalsContent() {
  const goals = useCachedQuery(['goals'], () => getApi().goals.list());
  const [active, setActive] = useState<Goal | null>(null);
  const [creating, setCreating] = useState(false);
  const all = goals.data?.data ?? [];
  const list = all.filter((g) => !g.archived);
  const archived = all.filter((g) => g.archived);

  return (
    <Screen title="Goals" close refreshing={goals.isRefetching} onRefresh={() => goals.refetch()}>
      {goals.data?.fromCache ? (
        <Banner tone="neutral" icon="offline" title="Offline, showing the last saved goals" />
      ) : null}
      {goals.isError && !goals.data ? (
        <ErrorCard message={errorMessage(goals.error)} onRetry={() => goals.refetch()} />
      ) : null}
      {goals.isLoading ? <Skeleton className="h-32 w-full" /> : null}
      {goals.data && list.length === 0 ? (
        <EmptyState
          icon="flag"
          title="No goals yet"
          body="Start with an emergency fund of 3 to 6 months of expenses."
        />
      ) : null}
      {list.map((g) => (
        <Pressable
          key={g.id}
          accessibilityRole="button"
          accessibilityHint="Set money aside, edit or see the history"
          onPress={() => setActive(g)}
        >
          <Card className="gap-2">
            <Row className="justify-between">
              <Text weight="semibold">{g.name}</Text>
              {g.projection.complete ? (
                <Chip label="Complete" tone="positive" />
              ) : g.projection.onTrack === false ? (
                <Chip label="Off track" tone="warning" />
              ) : g.projection.onTrack ? (
                <Chip label="On track" tone="positive" />
              ) : null}
            </Row>
            <Row className="items-end justify-between">
              <Money value={g.currentAmount} className="text-xl" />
              <Text tabular className="text-sm text-muted">
                of {formatMoney(g.targetAmount)} · {percent(g.projection.progressBps)}
              </Text>
            </Row>
            <ProgressBar value={g.projection.progressBps / 10_000} />
            <Text className="text-sm text-muted">
              {g.projection.complete
                ? 'Target reached.'
                : [
                    g.projection.estimatedCompletionDate
                      ? `Est. ${formatDate(g.projection.estimatedCompletionDate)}`
                      : 'Set a monthly contribution to estimate a date',
                    g.projection.requiredMonthlyContribution !== null
                      ? `needs ${formatMoney(g.projection.requiredMonthlyContribution)}/mo`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
            </Text>
          </Card>
        </Pressable>
      ))}
      <Button label="New goal" variant="primary" icon="plus" onPress={() => setCreating(true)} />
      {archived.length ? (
        <View className="pt-2">
          <SectionTitle>Archived</SectionTitle>
          {archived.map((g) => (
            <ListRow
              key={g.id}
              icon="flag"
              title={g.name}
              right={formatMoney(g.currentAmount)}
              onPress={() => setActive(g)}
            />
          ))}
        </View>
      ) : null}
      {active ? <GoalSheet goal={active} onClose={() => setActive(null)} /> : null}
      {creating ? <NewGoalSheet onClose={() => setCreating(false)} /> : null}
    </Screen>
  );
}
