import type { Category } from '@mm/api-client';
import {
  addMonthsClamped,
  endOfMonth,
  formatMoney,
  monthCategories,
  monthElapsedPercent,
  spendingByMonth,
  startOfMonth,
  type CategorySpending,
  type MonthSpending,
} from '@mm/finance-engine';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { EmptyState, ErrorState, MainNumber, PageHeader, RoundIcon } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/card';
import { ProgressBar, Skeleton } from '@/components/ui/misc';
import { categoryIcon } from '@/lib/entry-icons';
import { monthName } from '@/lib/format';
import {
  useCategories,
  useDashboard,
  useFeatures,
  useToday,
  useTransactionsBetween,
} from '@/lib/queries';
import { cn } from '@/lib/utils';

const MONTHS_SHOWN = 6;

export function SpendingPage() {
  const today = useToday();
  const features = useFeatures();
  const from = addMonthsClamped(startOfMonth(today), 1 - MONTHS_SHOWN, 1);
  const entries = useTransactionsBetween(from, today);
  const categories = useCategories();
  const [picked, setPicked] = useState<string | null>(null);

  const months = useMemo(
    () => spendingByMonth(entries.data ?? [], today, MONTHS_SHOWN),
    [entries.data, today],
  );
  const thisMonth = months[months.length - 1]!;
  const selected = months.find((m) => m.month === picked) ?? thisMonth;
  const byCategory = useMemo(
    () => monthCategories(entries.data ?? [], selected.month),
    [entries.data, selected.month],
  );
  const categoryById = useMemo(
    () => new Map((categories.data ?? []).map((c) => [c.id, c])),
    [categories.data],
  );

  if (entries.isError) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Spending" />
        <ErrorState error={entries.error} onRetry={() => void entries.refetch()} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Spending" />
      <div className="grid gap-x-14 gap-y-4 lg:grid-cols-[400px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <MainNumber
            label={`Spent in ${monthName(selected.month)}`}
            value={entries.data ? selected.total : undefined}
            caption="Transfers are not counted"
          />
          {entries.data ? (
            <MonthBars months={months} selected={selected.month} onSelect={setPicked} />
          ) : (
            <Skeleton className="h-36" />
          )}
          {entries.data && features.budgets && selected === thisMonth ? (
            <BudgetPanel today={today} />
          ) : null}
        </div>
        <div className="min-w-0 lg:pt-4">
          {byCategory.length ? (
            <ul>
              {byCategory.map((c) => (
                <CategoryRow
                  key={c.categoryId ?? 'none'}
                  spending={c}
                  month={selected.month}
                  category={c.categoryId ? categoryById.get(c.categoryId) : undefined}
                />
              ))}
            </ul>
          ) : entries.data ? (
            <EmptyState
              icon="budgets"
              title={`Nothing spent in ${monthName(selected.month)}`}
              description="Expenses you record show up here by category."
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function MonthBars({
  months,
  selected,
  onSelect,
}: {
  months: MonthSpending[];
  selected: string;
  onSelect: (month: string) => void;
}) {
  const highest = Math.max(1, ...months.map((m) => m.total));
  return (
    <div className="flex h-36" role="group" aria-label="Month">
      {months.map((m) => {
        const active = m.month === selected;
        return (
          <button
            key={m.month}
            type="button"
            aria-pressed={active}
            aria-label={`${monthName(m.month)}, ${formatMoney(m.total)}`}
            onClick={() => onSelect(m.month)}
            className="group flex flex-1 cursor-pointer flex-col items-center gap-2"
          >
            <span className="flex w-7 flex-1 items-end">
              <span
                className={cn(
                  'w-full rounded-md transition-colors',
                  active ? 'bg-ink' : 'bg-border group-hover:bg-subtle',
                )}
                style={{ height: `${Math.max(3, (Math.max(0, m.total) / highest) * 100)}%` }}
              />
            </span>
            <span className={cn('text-[12px] leading-4', active ? 'font-semibold' : 'text-muted')}>
              {monthName(m.month).slice(0, 3)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** This month's budget. Without an overall limit, only the budgeted categories count. */
function BudgetPanel({ today }: { today: string }) {
  const dashboard = useDashboard();
  if (!dashboard.data) return null;
  const { limit = 0, spent = 0 } = dashboard.data.budget ?? {};
  if (limit <= 0) {
    return (
      <Panel className="flex h-12 items-center justify-between pr-2.5 pl-4">
        <span className="font-medium">No monthly budget yet</span>
        <Button variant="on-soft" size="sm" asChild>
          <Link to="/budgets">Set one</Link>
        </Button>
      </Panel>
    );
  }
  const left = limit - spent;
  const used = Math.round((Math.max(0, spent) * 100) / limit);
  const limitText = formatMoney(limit, { compactZeroCents: true });
  return (
    <Link to="/budgets" className="block rounded-card">
      <Panel className="flex flex-col gap-2.5 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium">Budget</span>
          <span
            className={cn(
              'tabular text-[12px] leading-4',
              left < 0 ? 'text-negative' : 'text-muted',
            )}
          >
            {left < 0
              ? `${formatMoney(-left)} over ${limitText}`
              : `${formatMoney(left)} left of ${limitText}`}
          </span>
        </div>
        <ProgressBar label="Budget used" value={used} tone={left < 0 ? 'negative' : 'ink'} />
        <p className="text-[12px] leading-4 text-muted">
          {used}% used with {monthElapsedPercent(today)}% of the month gone
        </p>
      </Panel>
    </Link>
  );
}

function CategoryRow({
  spending,
  category,
  month,
}: {
  spending: CategorySpending;
  category: Category | undefined;
  month: string;
}) {
  const className = '-mx-2 flex min-h-[52px] items-center gap-3 rounded-input px-2';
  const body = (
    <>
      <RoundIcon name={categoryIcon(category)} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="truncate font-medium">{category?.name ?? 'No category'}</span>
        <span
          aria-hidden
          className="h-1 rounded-full bg-ink"
          style={{ width: `${Math.max(1, spending.share * 100)}%` }}
        />
      </div>
      <div className="tabular text-right">
        <div className="font-medium">{formatMoney(spending.amount)}</div>
        <div className="text-[12px] leading-4 text-muted">
          {spending.percent === 0 && spending.amount > 0 ? '<1' : spending.percent}%
        </div>
      </div>
    </>
  );
  const from = startOfMonth(month);
  return (
    <li>
      {spending.categoryId ? (
        <Link
          to={`/transactions?category=${spending.categoryId}&from=${from}&to=${endOfMonth(from)}`}
          className={`${className} transition-colors hover:bg-soft`}
        >
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}
