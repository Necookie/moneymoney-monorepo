import type { Account, Category, Transaction, TransactionPage } from '@mm/api-client';
import type { TransactionType } from '@mm/types';
import { addDays, frequentCategories } from '@mm/finance-engine';
import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { Link } from 'react-router';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import { AccountSelect, DateInput } from '@/components/form-controls';
import { Icon } from '@/components/icons/icon';
import { Button } from '@/components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Segmented } from '@/components/ui/misc';
import { useApi } from '@/lib/api';
import { moneyToInput, parseTags, readMoney, TRANSACTION_TYPE_LABEL } from '@/lib/format';
import { ErrorState, SkeletonRows } from '@/components/states';
import { categoryIcon } from '@/lib/entry-icons';
import { readLastAccount, rememberLastAccount } from '@/lib/last-account';
import {
  invalidateFinancial,
  qk,
  useAccounts,
  useLookups,
  useToday,
  useTransactionsBetween,
} from '@/lib/queries';
import { cn, newId } from '@/lib/utils';

interface DialogState {
  open: boolean;
  editing: Transaction | null;
  defaults?: Partial<Pick<Transaction, 'type' | 'accountId' | 'categoryId'>>;
}

interface TransactionDialogApi {
  openCreate: (defaults?: DialogState['defaults']) => void;
  openEdit: (tx: Transaction) => void;
}

const Ctx = createContext<TransactionDialogApi | null>(null);

export function useTransactionDialog(): TransactionDialogApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTransactionDialog must be used inside TransactionDialogProvider');
  return ctx;
}

/** Global "Add transaction" dialog, opened from the sidebar, the N shortcut and pages. */
export function TransactionDialogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DialogState>({ open: false, editing: null });
  const openCreate = useCallback(
    (defaults?: DialogState['defaults']) => setState({ open: true, editing: null, defaults }),
    [],
  );
  const openEdit = useCallback((tx: Transaction) => setState({ open: true, editing: tx }), []);
  const api = useMemo(() => ({ openCreate, openEdit }), [openCreate, openEdit]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <Dialog open={state.open} onOpenChange={(open) => setState((s) => ({ ...s, open }))}>
        {state.open ? (
          <TransactionForm
            key={state.editing?.id ?? 'new'}
            editing={state.editing}
            defaults={state.defaults}
            onDone={() => setState((s) => ({ ...s, open: false }))}
          />
        ) : null}
      </Dialog>
    </Ctx.Provider>
  );
}

const MAIN_TYPES: readonly TransactionType[] = ['expense', 'income', 'transfer'];
const RARE_TYPES: readonly TransactionType[] = ['refund', 'adjustment'];

/** Only the kinds whose effect isn't obvious are explained. */
const TYPE_HINT: Partial<Record<TransactionType, string>> = {
  transfer: 'Between your own accounts. Not counted as income or spending.',
  refund: 'Money back from an earlier expense. Lowers spending in its category.',
  adjustment: 'Corrects a balance. Use a minus to lower it.',
};

/** Category tiles shown before "More". */
const TILES = 3;

type Errors = Partial<Record<'amount' | 'accountId' | 'counterAccountId' | 'occurredOn', string>>;

/**
 * Waits for accounts/categories before mounting the form, so the default account is preselected
 * and "add your first account" is never shown just because the accounts list is still loading
 * (e.g. tapping + right after opening the app on a phone).
 */
function TransactionForm({
  editing,
  defaults,
  onDone,
}: {
  editing: Transaction | null;
  defaults?: DialogState['defaults'];
  onDone: () => void;
}) {
  const accountsQuery = useAccounts();
  const { accounts, categories, isLoading } = useLookups();
  const activeAccounts = accounts.filter((a) => !a.archived);
  const title = editing ? 'Edit entry' : 'Add';

  if (accountsQuery.isError) {
    return (
      <DialogContent title={title}>
        <DialogBody>
          <ErrorState
            error={accountsQuery.error}
            title="Couldn't load your accounts"
            compact
            onRetry={() => void accountsQuery.refetch()}
          />
        </DialogBody>
      </DialogContent>
    );
  }

  if (isLoading) {
    return (
      <DialogContent title={title}>
        <DialogBody>
          <SkeletonRows rows={3} />
        </DialogBody>
      </DialogContent>
    );
  }

  if (accounts.length > 0 && activeAccounts.length === 0 && !editing) {
    return (
      <DialogContent title="Add">
        <DialogBody>
          <p className="text-sm text-muted">
            All accounts are archived. Unarchive or add an account first.
          </p>
        </DialogBody>
        <DialogFooter>
          <Button asChild variant="primary">
            <Link to="/accounts" onClick={onDone}>
              Go to accounts
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    );
  }

  if (accounts.length === 0) {
    return (
      <DialogContent title="Add" description="Every entry belongs to an account.">
        <DialogBody>
          <p className="text-sm text-muted">
            Add your first account (cash, bank, e-wallet, savings or credit card) before recording
            money.
          </p>
        </DialogBody>
        <DialogFooter>
          <Button asChild variant="primary">
            <Link to="/accounts?new=1" onClick={onDone}>
              Add an account
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    );
  }

  return (
    <TransactionFormBody
      editing={editing}
      defaults={defaults}
      onDone={onDone}
      accounts={accounts}
      categories={categories}
    />
  );
}

function TransactionFormBody({
  editing,
  defaults,
  onDone,
  accounts,
  categories,
}: {
  editing: Transaction | null;
  defaults?: DialogState['defaults'];
  onDone: () => void;
  accounts: Account[];
  categories: Category[];
}) {
  const api = useApi();
  const qc = useQueryClient();
  const today = useToday();
  const activeAccounts = accounts.filter((a) => !a.archived);

  const [type, setType] = useState<TransactionType>(editing?.type ?? defaults?.type ?? 'expense');
  const [amount, setAmount] = useState(moneyToInput(editing?.amount));
  const [accountId, setAccountId] = useState(
    editing?.accountId ??
      defaults?.accountId ??
      activeAccounts.find((a) => a.id === readLastAccount())?.id ??
      activeAccounts[0]?.id ??
      '',
  );
  const [counterAccountId, setCounterAccountId] = useState(editing?.counterAccountId ?? '');
  const [categoryId, setCategoryId] = useState(editing?.categoryId ?? defaults?.categoryId ?? '');
  const [occurredOn, setOccurredOn] = useState(editing?.occurredOn ?? today);
  const [description, setDescription] = useState(editing?.description ?? '');
  const [tags, setTags] = useState((editing?.tags ?? []).join(', '));
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [showMore, setShowMore] = useState(
    !!editing && (editing.tags.length > 0 || !!editing.notes),
  );

  const categoryKind =
    type === 'income' ? 'income' : type === 'transfer' || type === 'adjustment' ? null : 'expense';

  // Runs after the dialog has closed, so it must not depend on this form staying mounted.
  const undo = useMutation({
    mutationFn: (id: string) => api.transactions.remove(id),
    onSuccess: () => toast('Entry removed'),
    onSettled: () => invalidateFinancial(qc),
  });

  const save = useMutation({
    mutationFn: async (body: Parameters<typeof api.transactions.create>[0]) => {
      if (editing) {
        const { id: _id, ...patch } = body;
        return api.transactions.update(editing.id, {
          ...patch,
          counterAccountId: body.type === 'transfer' ? body.counterAccountId : null,
          categoryId: body.categoryId ?? null,
          notes: body.notes ?? null,
        });
      }
      return api.transactions.create(body);
    },
    onMutate: async (body) => {
      if (!editing) return undefined;
      // Optimistic edit: patch the row in every cached transaction page.
      await qc.cancelQueries({ queryKey: qk.transactions });
      const snapshot = qc.getQueriesData<InfiniteData<TransactionPage>>({
        queryKey: ['transactions', 'list'],
      });
      qc.setQueriesData<InfiniteData<TransactionPage>>(
        { queryKey: ['transactions', 'list'] },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((p) => ({
              ...p,
              items: p.items.map((t) =>
                t.id === editing.id
                  ? {
                      ...t,
                      ...body,
                      id: t.id,
                      counterAccountId: body.counterAccountId ?? null,
                      categoryId: body.categoryId ?? null,
                      notes: body.notes ?? null,
                      tags: body.tags ?? t.tags,
                      description: body.description ?? t.description,
                    }
                  : t,
              ),
            })),
          },
      );
      return { snapshot };
    },
    onError: (_err, _body, ctx) => {
      ctx?.snapshot.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSuccess: (tx) => {
      const kind = TRANSACTION_TYPE_LABEL[tx.type];
      if (editing) toast('Changes saved');
      else {
        rememberLastAccount(tx.accountId);
        toast(`${kind} saved`, {
          action: { label: 'Undo', onClick: () => undo.mutate(tx.id) },
        });
      }
      onDone();
    },
    onSettled: () => invalidateFinancial(qc),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    const parsed = readMoney(amount, { allowNegative: type === 'adjustment' });
    if (!parsed.ok) next.amount = parsed.error;
    if (!accountId) next.accountId = 'Choose an account';
    if (type === 'transfer') {
      if (!counterAccountId) next.counterAccountId = 'Choose the destination account';
      else if (counterAccountId === accountId)
        next.counterAccountId = 'Pick a different account than the source';
    }
    if (!occurredOn) next.occurredOn = 'Choose a date';
    // Actual ≠ projected: future money belongs in the planner (the picker's `max` is only a hint
    // and typed dates bypass it). Existing future-dated rows can still be edited as-is.
    else if (occurredOn > today && occurredOn !== editing?.occurredOn)
      next.occurredOn = "Can't be in the future. Plan it in the Calendar instead";
    setErrors(next);
    if (Object.keys(next).length > 0 || !parsed.ok) return;

    save.mutate({
      id: editing?.id ?? newId(),
      type,
      amount: parsed.value,
      accountId,
      counterAccountId: type === 'transfer' ? counterAccountId : null,
      categoryId: categoryKind && categoryId ? categoryId : null,
      occurredOn,
      description: description.trim(),
      notes: notes.trim() ? notes.trim() : null,
      tags: parseTags(tags),
    });
  }

  function changeType(next: TransactionType) {
    setType(next);
    setCategoryId('');
    setErrors({});
  }

  return (
    <DialogContent title={editing ? 'Edit entry' : 'Add'}>
      <form onSubmit={submit} noValidate>
        <DialogBody>
          <Segmented
            label="Kind of entry"
            value={type}
            onChange={changeType}
            options={(RARE_TYPES.includes(type) ? [...MAIN_TYPES, type] : MAIN_TYPES).map((t) => ({
              value: t,
              label: TRANSACTION_TYPE_LABEL[t],
            }))}
          />

          <AmountEntry
            value={amount}
            onChange={setAmount}
            allowNegative={type === 'adjustment'}
            error={errors.amount}
            hint={TYPE_HINT[type]}
          />

          {categoryKind ? (
            <CategoryTiles
              key={categoryKind}
              type={type}
              today={today}
              categories={categories.filter(
                (c) => c.kind === categoryKind && (!c.archived || c.id === categoryId),
              )}
              value={categoryId}
              onChange={setCategoryId}
            />
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={type === 'transfer' ? 'From' : 'Account'}
              htmlFor="tx-account"
              error={errors.accountId}
            >
              <AccountSelect
                id="tx-account"
                accounts={accounts}
                value={accountId}
                onChange={setAccountId}
                placeholder="Choose account"
              />
            </Field>
            {type === 'transfer' ? (
              <Field label="To" htmlFor="tx-counter" error={errors.counterAccountId}>
                <AccountSelect
                  id="tx-counter"
                  accounts={accounts.filter((a) => a.id !== accountId)}
                  value={counterAccountId}
                  onChange={setCounterAccountId}
                  placeholder="Choose account"
                />
              </Field>
            ) : null}
            <Field label="Date" htmlFor="tx-date" error={errors.occurredOn}>
              <DateInput
                id="tx-date"
                value={occurredOn}
                max={today}
                onChange={(e) => setOccurredOn(e.target.value)}
              />
            </Field>
            <Field
              label="Description"
              htmlFor="tx-desc"
              optional
              className={type === 'transfer' ? undefined : 'sm:col-span-2'}
            >
              <Input
                id="tx-desc"
                value={description}
                maxLength={200}
                placeholder={type === 'transfer' ? 'Move to savings' : 'Groceries at SM'}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
          </div>

          {showMore ? (
            <>
              <Field label="Tags" htmlFor="tx-tags" optional hint="Separate with commas">
                <Input id="tx-tags" value={tags} onChange={(e) => setTags(e.target.value)} />
              </Field>
              <Field label="Notes" htmlFor="tx-notes" optional>
                <Textarea
                  id="tx-notes"
                  rows={2}
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12px] text-muted">Other kinds</span>
                {RARE_TYPES.map((t) => (
                  <Button key={t} size="sm" disabled={type === t} onClick={() => changeType(t)}>
                    {TRANSACTION_TYPE_LABEL[t]}
                  </Button>
                ))}
              </div>
            </>
          ) : (
            <Button
              variant="link"
              size="sm"
              className="self-start px-0"
              onClick={() => setShowMore(true)}
            >
              Tags, notes, refund or adjustment
            </Button>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            disabled={save.isPending}
          >
            {save.isPending
              ? 'Saving…'
              : editing
                ? 'Save changes'
                : `Save ${TRANSACTION_TYPE_LABEL[type].toLowerCase()}`}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

/** The amount, large and centered. It has the cursor when the dialog opens. */
function AmountEntry({
  value,
  onChange,
  allowNegative,
  error,
  hint,
}: {
  value: string;
  onChange: (value: string) => void;
  allowNegative: boolean;
  error?: string;
  hint?: string;
}) {
  const note = error ?? hint;
  return (
    <div className="py-2 text-center">
      <label
        className={cn(
          'tabular flex cursor-text items-baseline justify-center text-[36px] leading-11 font-semibold tracking-[-0.04em]',
          !value && 'text-subtle',
        )}
      >
        <span aria-hidden>₱</span>
        <span className="sr-only">Amount</span>
        <input
          autoFocus
          type="text"
          // The decimal keypad has no minus key, so adjustments get the full keyboard.
          inputMode={allowNegative ? 'text' : 'decimal'}
          autoComplete="off"
          placeholder="0"
          maxLength={16}
          value={value}
          aria-invalid={!!error}
          aria-describedby={note ? 'tx-amount-note' : undefined}
          onChange={(e) => onChange(e.target.value)}
          // Grows with the text so the sign and digits stay centered together.
          style={{ width: `${Math.max(1, value.length) + 0.3}ch` }}
          className="min-w-0 border-0 bg-transparent p-0 text-ink outline-none placeholder:text-subtle"
        />
      </label>
      {note ? (
        <p
          id="tx-amount-note"
          role={error ? 'alert' : undefined}
          className={cn('mt-1 text-[12px] leading-4', error ? 'text-negative' : 'text-muted')}
        >
          {note}
        </p>
      ) : null}
    </div>
  );
}

/** The most used categories first; the rest open in place. */
function CategoryTiles({
  type,
  today,
  categories,
  value,
  onChange,
}: {
  type: TransactionType;
  today: string;
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
}) {
  const since = addDays(today, -90);
  const recent = useTransactionsBetween(since, today);
  const [all, setAll] = useState(false);
  const sorted = useMemo(() => {
    const order = frequentCategories(
      recent.data ?? [],
      type === 'refund' ? 'expense' : type,
      since,
    );
    const rank = (c: Category) => {
      const i = order.indexOf(c.id);
      return i < 0 ? order.length : i;
    };
    return [...categories].sort((a, b) => rank(a) - rank(b));
  }, [recent.data, categories, type, since]);

  const collapsible = sorted.length > TILES + 1;
  let shown = sorted;
  if (collapsible && !all) {
    shown = sorted.slice(0, TILES);
    const chosen = sorted.find((c) => c.id === value);
    if (chosen && !shown.includes(chosen)) shown = [...shown.slice(0, TILES - 1), chosen];
  }
  const tile =
    'flex h-[72px] min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-input px-1 text-[12px] leading-4 transition-colors';
  return (
    <div role="group" aria-label="Category" className="grid grid-cols-4 gap-2">
      {shown.map((c) => {
        const active = c.id === value;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? '' : c.id)}
            className={cn(
              tile,
              active ? 'bg-ink font-semibold text-canvas' : 'bg-soft hover:bg-border',
            )}
          >
            <Icon name={categoryIcon(c)} size={20} />
            <span className="max-w-full truncate">{c.name}</span>
          </button>
        );
      })}
      {collapsible && !all ? (
        <button
          type="button"
          onClick={() => setAll(true)}
          className={cn(tile, 'bg-soft hover:bg-border')}
        >
          <Icon name="ellipsis" size={20} />
          More
        </button>
      ) : null}
    </div>
  );
}
