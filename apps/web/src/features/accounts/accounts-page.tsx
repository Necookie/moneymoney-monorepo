import type { Account } from '@mm/api-client';
import type { AccountType } from '@mm/types';
import { ACCOUNT_TYPES } from '@mm/types';
import { formatMoney } from '@mm/finance-engine';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { DateInput, MoneyInput } from '@/components/form-controls';
import { Icon } from '@/components/icons/icon';
import { ListRow } from '@/components/rows';
import {
  EmptyState,
  ErrorState,
  MainNumber,
  PageHeader,
  SectionTitle,
  SkeletonRows,
} from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  ConfirmDialog,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { useTransactionDialog } from '@/features/transactions/transaction-dialog';
import { errorMessage, isApiError, useApi } from '@/lib/api';
import { ACCOUNT_TYPE_LABEL, moneyToInput, readMoney } from '@/lib/format';
import { FeatureDisabledState } from '@/components/feature-disabled-state';
import { invalidateFinancial, useAccounts, useFeatures, useToday } from '@/lib/queries';
import { ACCOUNT_ICON } from '@/lib/entry-icons';

export function AccountsPage() {
  // Gate in a wrapper so the page's hooks never run conditionally (toggling the feature while
  // this page is open — e.g. from the Android app, picked up on window focus — would otherwise
  // change the hook order and crash the page).
  const features = useFeatures();
  if (!features.accounts) {
    return (
      <FeatureDisabledState
        featureName="Accounts"
        description="Enable Accounts in Settings to manage cash, bank, e-wallet, savings, and credit accounts."
      />
    );
  }
  return <AccountsContent />;
}

function AccountsContent() {
  const accounts = useAccounts();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Account | 'new' | null>(
    params.get('new') === '1' ? 'new' : null,
  );
  const [deleting, setDeleting] = useState<Account | null>(null);
  const api = useApi();
  const qc = useQueryClient();
  const { openCreate } = useTransactionDialog();

  const closeEditor = () => {
    setEditing(null);
    if (params.get('new')) navigate('/accounts', { replace: true });
  };

  const archive = useMutation({
    mutationFn: (a: Account) => api.accounts.update(a.id, { archived: !a.archived }),
    onSuccess: (a) => toast.success(a.archived ? `${a.name} archived` : `${a.name} restored`),
    onSettled: () => invalidateFinancial(qc),
  });

  const remove = useMutation({
    mutationFn: (a: Account) => api.accounts.remove(a.id),
    meta: { silent: true },
    onSuccess: () => toast.success('Account deleted'),
    onError: (err) => {
      if (isApiError(err) && err.status === 409) {
        toast.error('This account has transactions or planned items', {
          description: 'Archive it instead — history is kept and it disappears from pickers.',
        });
      } else {
        toast.error(errorMessage(err), {
          description:
            isApiError(err) && err.requestId ? `Request ID: ${err.requestId}` : undefined,
        });
      }
    },
    onSettled: () => invalidateFinancial(qc),
  });

  const all = accounts.data ?? [];
  const active = all.filter((a) => !a.archived);
  const archived = all.filter((a) => a.archived);
  const have = active.filter((a) => a.type !== 'credit');
  const owe = active.filter((a) => a.type === 'credit');
  const sum = (list: Account[]) => list.reduce((total, a) => total + a.balance, 0);
  const group = (title: string, list: Account[], total: number) =>
    list.length ? (
      <section>
        <SectionTitle right={<span className="tabular font-semibold">{formatMoney(total)}</span>}>
          {title}
        </SectionTitle>
        <ul>
          {list.map((a) => (
            <AccountRow
              key={a.id}
              account={a}
              onEdit={() => setEditing(a)}
              onArchive={() => archive.mutate(a)}
              onDelete={() => setDeleting(a)}
            />
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Accounts" />

      {accounts.isError ? (
        <ErrorState error={accounts.error} onRetry={() => void accounts.refetch()} />
      ) : accounts.isPending ? (
        <>
          <MainNumber label="Net balance" value={undefined} />
          <SkeletonRows rows={5} />
        </>
      ) : all.length === 0 ? (
        <EmptyState
          icon="accounts"
          title="No accounts yet"
          description="Add where your money lives — with today's balance — to start tracking and forecasting."
          action={
            <Button variant="primary" size="sm" onClick={() => setEditing('new')}>
              Add your first account
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <MainNumber
              label="Net balance"
              value={sum(all)}
              caption="Recorded money only, no planned items"
            />
            <div className="flex gap-2.5 *:flex-1 lg:*:flex-none">
              <Button size="lg" onClick={() => openCreate({ type: 'transfer' })}>
                <Icon name="transactions" size={18} />
                Transfer
              </Button>
              <Button size="lg" onClick={() => setEditing('new')}>
                <Icon name="plus" size={18} />
                Add account
              </Button>
            </div>
          </div>
          <div className="grid gap-x-14 gap-y-5 lg:grid-cols-2 lg:items-start">
            {group('You have', have, sum(have))}
            {group('You owe', owe, -sum(owe))}
            {/* Archived accounts still count toward the net balance, so they stay visible. */}
            {group('Archived', archived, sum(archived))}
          </div>
        </>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && closeEditor()}>
        {editing !== null ? (
          <AccountForm
            key={editing === 'new' ? 'new' : editing.id}
            account={editing === 'new' ? null : editing}
            onDone={closeEditor}
          />
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'account'}?`}
        description="Only accounts with no transactions or planned items can be deleted. Otherwise, archive the account to keep its history."
        confirmLabel="Delete account"
        destructive
        pending={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting);
          setDeleting(null);
        }}
      />
    </div>
  );
}

function AccountRow({
  account: a,
  onEdit,
  onArchive,
  onDelete,
}: {
  account: Account;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  return (
    <ListRow
      icon={ACCOUNT_ICON[a.type]}
      title={a.name}
      details={`${ACCOUNT_TYPE_LABEL[a.type]}${a.isDemo ? ' · demo' : ''}`}
      value={formatMoney(a.balance)}
      to={`/transactions?account=${a.id}`}
      action={
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${a.name}`}>
              <Icon name="ellipsis" size={18} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={onEdit}>
              <Icon name="edit" size={14} />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onArchive}>
              <Icon name="archive" size={14} />
              {a.archived ? 'Restore' : 'Archive'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onDelete}>
              <Icon name="trash" size={14} />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      }
    />
  );
}

function AccountForm({ account, onDone }: { account: Account | null; onDone: () => void }) {
  const api = useApi();
  const qc = useQueryClient();
  const today = useToday();
  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<AccountType>(account?.type ?? 'bank');
  const credit = type === 'credit';
  const [opening, setOpening] = useState(
    account ? moneyToInput(credit ? -account.openingBalance || 0 : account.openingBalance) : '',
  );
  const [openingDate, setOpeningDate] = useState(account?.openingDate ?? today);
  const [errors, setErrors] = useState<{ name?: string; opening?: string }>({});

  const save = useMutation({
    mutationFn: (body: { name: string; openingBalance: number; openingDate: string }) =>
      account
        ? api.accounts.update(account.id, body)
        : api.accounts.create({ ...body, type, currency: 'PHP' }),
    onSuccess: (a) => {
      toast.success(account ? 'Account updated' : `${a.name} added`);
      onDone();
    },
    onSettled: () => invalidateFinancial(qc),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Give the account a name';
    // Cards: the user enters what they owe; a minus means the card is in credit. Stored reversed.
    const parsed = opening.trim()
      ? readMoney(opening, { allowNegative: true, allowZero: true })
      : ({ ok: true, value: 0 } as const);
    if (!parsed.ok) next.opening = parsed.error;
    setErrors(next);
    if (!parsed.ok || Object.keys(next).length) return;
    save.mutate({
      name: name.trim(),
      openingBalance: credit ? -parsed.value || 0 : parsed.value,
      openingDate,
    });
  }

  return (
    <DialogContent
      title={account ? `Edit ${account.name}` : 'Add account'}
      description="Use the balance on the opening date; later transactions adjust it automatically."
    >
      <form onSubmit={submit} noValidate>
        <DialogBody>
          <Field label="Name" htmlFor="acc-name" error={errors.name}>
            <Input
              id="acc-name"
              autoFocus
              maxLength={120}
              value={name}
              placeholder="e.g. BPI Savings, GCash, Wallet"
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field
            label="Type"
            htmlFor="acc-type"
            hint={account ? 'The type cannot be changed after creation.' : undefined}
          >
            <NativeSelect
              id="acc-type"
              value={type}
              disabled={!!account}
              onChange={(e) => setType(e.target.value as AccountType)}
            >
              {ACCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {ACCOUNT_TYPE_LABEL[t]}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={credit ? 'Amount owed' : 'Opening balance'}
              htmlFor="acc-opening"
              error={errors.opening}
              hint={
                credit
                  ? 'Owed on the opening date. Use a minus if the card is in credit.'
                  : undefined
              }
            >
              <MoneyInput
                id="acc-opening"
                value={opening}
                allowNegative
                onChange={(e) => setOpening(e.target.value)}
              />
            </Field>
            <Field label="Opening date" htmlFor="acc-date">
              <DateInput
                id="acc-date"
                value={openingDate}
                max={today}
                onChange={(e) => setOpeningDate(e.target.value)}
              />
            </Field>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : account ? 'Save changes' : 'Add account'}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
