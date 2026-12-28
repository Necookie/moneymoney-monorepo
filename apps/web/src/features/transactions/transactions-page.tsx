import type { Transaction } from '@mm/api-client';
import type { TransactionType } from '@mm/types';
import { addDays, dateInTimeZone, endOfMonth, formatMoney, startOfMonth } from '@mm/finance-engine';
import { useSearchParams } from 'react-router';
import { useEffect, useMemo, useState } from 'react';
import { DateInput } from '@/components/form-controls';
import { Icon } from '@/components/icons/icon';
import { AiBadge } from '@/components/rows';
import {
  EmptyState,
  ErrorState,
  MainNumber,
  PageHeader,
  RoundIcon,
  SkeletonRows,
} from '@/components/states';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { Pills } from '@/components/ui/misc';
import { AI_TAG, isAiEntry } from '@/lib/ai-entries';
import { entryIcon } from '@/lib/entry-icons';
import { dayHeading, shiftMonth, TRANSACTION_TYPE_LABEL } from '@/lib/format';
import {
  useDashboard,
  useLookups,
  useTimezone,
  useToday,
  useTransactions,
  type TransactionFilters,
} from '@/lib/queries';
import { cn } from '@/lib/utils';
import { CsvImportDialog, useCsvExport } from './csv-dialogs';
import { useDeleteEntry } from './entry-actions';
import { useTransactionDialog } from './transaction-dialog';

type TypeFilter = 'all' | TransactionType;
type Preset = 'all' | 'this_month' | 'last_month' | 'last_30' | 'last_90' | 'this_year' | 'custom';

const PRESET_LABEL: Record<Preset, string> = {
  all: 'All time',
  this_month: 'This month',
  last_month: 'Last month',
  last_30: 'Last 30 days',
  last_90: 'Last 90 days',
  this_year: 'This year',
  custom: 'Custom range',
};

function presetRange(preset: Preset, today: string): { from?: string; to?: string } {
  switch (preset) {
    case 'this_month':
      return { from: startOfMonth(today), to: today };
    case 'last_month': {
      const key = shiftMonth(today.slice(0, 7), -1);
      return { from: `${key}-01`, to: endOfMonth(`${key}-01`) };
    }
    case 'last_30':
      return { from: addDays(today, -29), to: today };
    case 'last_90':
      return { from: addDays(today, -89), to: today };
    case 'this_year':
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
    default:
      return {};
  }
}

export function TransactionsPage() {
  const today = useToday();
  const timezone = useTimezone();
  const dashboard = useDashboard();
  const exportCsv = useCsvExport();
  const { deleteEntry, confirmDialog } = useDeleteEntry();
  const [params] = useSearchParams();
  const lookups = useLookups();
  const { openCreate, openEdit } = useTransactionDialog();

  const [type, setType] = useState<TypeFilter>((params.get('type') as TypeFilter) ?? 'all');
  const [accountId, setAccountId] = useState(params.get('account') ?? '');
  const [categoryId, setCategoryId] = useState(params.get('category') ?? '');
  const [tag, setTag] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [preset, setPreset] = useState<Preset>(
    params.has('from') || params.has('to') ? 'custom' : 'all',
  );
  const [customFrom, setCustomFrom] = useState(params.get('from') ?? '');
  const [customTo, setCustomTo] = useState(params.get('to') ?? '');
  const [importOpen, setImportOpen] = useState(params.get('import') === '1');
  // Arriving with a filter (from an account, say) shows which one is on.
  const [showFilters, setShowFilters] = useState(!!accountId || !!categoryId);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const range =
    preset === 'custom'
      ? { from: customFrom || undefined, to: customTo || undefined }
      : presetRange(preset, today);

  const baseFilters: TransactionFilters = useMemo(
    () => ({
      accountId: accountId || undefined,
      categoryId: categoryId || undefined,
      tag: tag.trim() || undefined,
      q: debounced || undefined,
      from: range.from,
      to: range.to,
    }),
    [accountId, categoryId, tag, debounced, range.from, range.to],
  );
  const filters: TransactionFilters = useMemo(
    () => ({ ...baseFilters, type: type === 'all' ? undefined : type }),
    [baseFilters, type],
  );

  const list = useTransactions(filters);

  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const totals = list.data?.pages[0]?.totals;
  const hasFilters =
    type !== 'all' || !!accountId || !!categoryId || !!tag || !!debounced || preset !== 'all';

  function clearFilters() {
    setType('all');
    setAccountId('');
    setCategoryId('');
    setTag('');
    setSearch('');
    setPreset('all');
    setCustomFrom('');
    setCustomTo('');
  }

  const month = dashboard.data?.month;
  const otherFilters = [accountId, categoryId, tag, preset !== 'all'].filter(Boolean).length;
  const days = groupByDay(items);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Transactions"
        actions={
          <>
            <div className="relative min-w-0 flex-1 lg:w-64 lg:flex-none">
              <Icon
                name="search"
                size={16}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
              />
              <Input
                type="search"
                aria-label="Search description and notes"
                placeholder="Search"
                className="!rounded-full pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button
              aria-expanded={showFilters}
              aria-controls="tx-filters"
              onClick={() => setShowFilters((v) => !v)}
            >
              <Icon name="sliders" size={16} />
              Filters{otherFilters ? ` (${otherFilters})` : ''}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" aria-label="Import or export">
                  <Icon name="ellipsis" size={18} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => setImportOpen(true)}>
                  <Icon name="upload" size={14} />
                  Import CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={exportCsv.isPending}
                  onSelect={() => exportCsv.mutate(filters)}
                >
                  <Icon name="download" size={14} />
                  {hasFilters ? 'Export these as CSV' : 'Export CSV'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      <MainNumber
        label="Net this month"
        value={month ? month.income - month.netSpending : undefined}
        signed
        caption={
          month
            ? `${formatMoney(month.income)} in, ${formatMoney(month.netSpending)} out`
            : undefined
        }
      />

      {showFilters ? (
        <Panel id="tx-filters" className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-4">
          <Field label="Account" htmlFor="tx-f-account">
            <NativeSelect
              id="tx-f-account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              <option value="">All accounts</option>
              {lookups.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Category" htmlFor="tx-f-category">
            <NativeSelect
              id="tx-f-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">All categories</option>
              {lookups.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.kind})
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Dates" htmlFor="tx-f-dates">
            <NativeSelect
              id="tx-f-dates"
              value={preset}
              onChange={(e) => setPreset(e.target.value as Preset)}
            >
              {(Object.keys(PRESET_LABEL) as Preset[]).map((p) => (
                <option key={p} value={p}>
                  {PRESET_LABEL[p]}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Tag" htmlFor="tx-f-tag">
            <Input
              id="tx-f-tag"
              value={tag}
              onChange={(e) => setTag(e.target.value.replace(/^#/, ''))}
            />
          </Field>
          {preset === 'custom' ? (
            <>
              <Field label="From" htmlFor="tx-from">
                <DateInput
                  id="tx-from"
                  value={customFrom}
                  max={customTo || undefined}
                  onChange={(e) => setCustomFrom(e.target.value)}
                />
              </Field>
              <Field label="To" htmlFor="tx-to">
                <DateInput
                  id="tx-to"
                  value={customTo}
                  min={customFrom || undefined}
                  onChange={(e) => setCustomTo(e.target.value)}
                />
              </Field>
            </>
          ) : null}
        </Panel>
      ) : null}

      <div className="flex flex-wrap items-center gap-1.5">
        <Pills
          label="Kind of entry"
          value={type}
          onChange={setType}
          options={[
            { value: 'all', label: 'All' },
            { value: 'expense', label: 'Expenses' },
            { value: 'income', label: 'Income' },
            { value: 'transfer', label: 'Transfers' },
            { value: 'refund', label: 'Refunds' },
            // Rare, so it only shows up when there are some.
            ...(type === 'adjustment' || list.data?.pages[0]?.countsByType.adjustment
              ? [{ value: 'adjustment' as const, label: 'Adjustments' }]
              : []),
          ]}
        />
        {hasFilters ? (
          <Button variant="link" size="sm" onClick={clearFilters}>
            Clear
          </Button>
        ) : null}
      </div>

      {hasFilters && totals && items.length ? (
        <p className="tabular text-[12px] leading-4 text-muted">
          {formatMoney(totals.income)} in, {formatMoney(totals.expenses - totals.refunds)} out in
          these results. Transfers are not counted.
        </p>
      ) : null}

      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.isPending ? (
        <SkeletonRows rows={8} />
      ) : items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon="search"
            title="Nothing matches"
            description="Try a wider date range or clear the filters."
            action={
              <Button size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon="receipt"
            title="No entries yet"
            description="Record what you spend and earn, or import a CSV from your bank."
            action={
              <>
                <Button variant="primary" size="sm" onClick={() => openCreate()}>
                  Add an entry
                </Button>
                <Button size="sm" onClick={() => setImportOpen(true)}>
                  Import CSV
                </Button>
              </>
            }
          />
        )
      ) : (
        <div className={cn('flex flex-col gap-4', list.isPlaceholderData && 'opacity-60')}>
          {days.map((day) => (
            <section key={day.date}>
              <h2 className="text-[12px] leading-6 text-muted">{dayHeading(day.date, today)}</h2>
              <ul>
                {day.items.map((t) => (
                  <EntryRow
                    key={t.id}
                    tx={t}
                    lookups={lookups}
                    addedToday={dateInTimeZone(new Date(t.createdAt), timezone) === today}
                    onEdit={() => openEdit(t)}
                    onDelete={() => deleteEntry(t)}
                  />
                ))}
              </ul>
            </section>
          ))}
          {list.hasNextPage ? (
            <Button
              className="self-center"
              disabled={list.isFetchingNextPage}
              onClick={() => void list.fetchNextPage()}
            >
              {list.isFetchingNextPage ? 'Loading…' : 'Show older'}
            </Button>
          ) : null}
        </div>
      )}

      <CsvImportDialog open={importOpen} onOpenChange={setImportOpen} />
      {confirmDialog}
    </div>
  );
}

/** Consecutive entries of the same date; the API already returns them newest first. */
function groupByDay(items: readonly Transaction[]): { date: string; items: Transaction[] }[] {
  const days: { date: string; items: Transaction[] }[] = [];
  for (const tx of items) {
    const last = days[days.length - 1];
    if (last?.date === tx.occurredOn) last.items.push(tx);
    else days.push({ date: tx.occurredOn, items: [tx] });
  }
  return days;
}

function EntryRow({
  tx,
  lookups,
  addedToday,
  onEdit,
  onDelete,
}: {
  tx: Transaction;
  lookups: ReturnType<typeof useLookups>;
  addedToday: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const category = lookups.categories.find((c) => c.id === tx.categoryId);
  const title =
    tx.description || (tx.type !== 'transfer' && category?.name) || TRANSACTION_TYPE_LABEL[tx.type];
  const account = lookups.accountName(tx.accountId);
  const meta =
    tx.type === 'transfer'
      ? `${account} to ${lookups.accountName(tx.counterAccountId)}`
      : [category && category.name !== title ? category.name : null, account]
          .filter(Boolean)
          .join(' · ');
  const labels = [
    tx.scheduledEventId ? 'planned' : null,
    ...tx.tags.filter((t) => t !== AI_TAG).map((t) => `#${t}`),
  ].filter(Boolean);
  const ai = isAiEntry(tx);
  const amount = signedDisplay(tx);
  return (
    <li className="flex items-center gap-1">
      <button
        type="button"
        onClick={onEdit}
        className="-mx-2 flex min-h-[52px] min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-input px-2 py-1.5 text-left transition-colors hover:bg-soft"
      >
        <RoundIcon name={entryIcon(tx.type, category)} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate font-medium">{title}</span>
            {ai ? <AiBadge /> : null}
          </span>
          <span className="block truncate text-[12px] leading-4 text-muted">
            {[meta, ...labels].join(' · ')}
          </span>
        </span>
        <span className={cn('tabular shrink-0', amount.className)}>{amount.text}</span>
      </button>
      {ai && addedToday ? (
        <Button size="sm" onClick={onDelete} aria-label={`Undo ${title}`}>
          Undo
        </Button>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${title}`}>
            <Icon name="ellipsis" size={18} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={onEdit}>
            <Icon name="edit" size={14} />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onDelete}>
            <Icon name="trash" size={14} />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

/** Money in gets a plus and more weight; transfers are gray and unsigned. */
function signedDisplay(t: Transaction): { text: string; className: string } {
  switch (t.type) {
    case 'income':
    case 'refund':
      return { text: `+${formatMoney(t.amount)}`, className: 'font-semibold' };
    case 'expense':
      return { text: `−${formatMoney(t.amount)}`, className: 'font-medium' };
    case 'transfer':
      return { text: formatMoney(t.amount), className: 'text-muted' };
    case 'adjustment':
      return { text: formatMoney(t.amount, { signed: true }), className: 'font-medium' };
  }
}
