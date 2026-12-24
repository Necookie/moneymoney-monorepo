import { useUser } from '@clerk/react';
import type { Dashboard } from '@mm/api-client';
import { formatMoney } from '@mm/finance-engine';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { BankCard } from '@/components/bank-card';
import { Icon, type IconName } from '@/components/icons/icon';
import { AiBadge, ListRow } from '@/components/rows';
import { ErrorState, PageHeader, RoundIcon, SectionTitle } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/misc';
import { useTransactionDialog } from '@/features/transactions/transaction-dialog';
import { AI_TAG, countAiAddedOn } from '@/lib/ai-entries';
import { useApi } from '@/lib/api';
import { ACCOUNT_ICON } from '@/lib/entry-icons';
import { weekdayDate } from '@/lib/format';
import {
  useAccounts,
  useDashboard,
  useFeatures,
  useMe,
  useTimezone,
  useToday,
  useTransactions,
} from '@/lib/queries';

const UPCOMING_SHOWN = 5;
const actionClass =
  'flex flex-1 cursor-pointer flex-col items-center gap-1.5 text-[12px] leading-4 font-medium';

export function OverviewPage() {
  const dashboard = useDashboard();
  const { user } = useUser();
  const title = user?.firstName ? `Hi, ${user.firstName}` : 'Home';

  if (dashboard.isError) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title={title} />
        <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
      </div>
    );
  }
  if (dashboard.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
        <PageHeader title={title} />
        <Skeleton className="aspect-[358/226] w-full max-w-[400px] rounded-[20px]" />
      </div>
    );
  }
  if (dashboard.data.isEmpty) return <FirstRun />;
  return <Home title={title} d={dashboard.data} />;
}

function Home({ title, d }: { title: string; d: Dashboard }) {
  const features = useFeatures();
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <PageHeader title={title} />
      <div className="grid gap-x-14 gap-y-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <BankCard
            label="Safe to spend"
            value={d.safeToSpend}
            to={features.forecast ? '/forecast' : undefined}
          />
          <QuickActions />
          <UrgentNotice count={features.insights ? d.alertCounts.critical : 0} />
          <AiAddedToday />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <AccountsPreview />
          {features.calendar ? <Upcoming d={d} /> : null}
          <ThisMonth d={d} />
        </div>
      </div>
    </div>
  );
}

function QuickActions() {
  const features = useFeatures();
  const { openCreate } = useTransactionDialog();
  const link = (to: string, icon: IconName, label: string) => (
    <Link to={to} className={actionClass}>
      <RoundIcon name={icon} size={48} />
      {label}
    </Link>
  );
  return (
    <div className="flex max-w-[400px]">
      <button
        type="button"
        className={actionClass}
        onClick={() => openCreate({ type: 'transfer' })}
      >
        <RoundIcon name="transactions" size={48} />
        Transfer
      </button>
      {features.calendar ? link('/calendar', 'calendar', 'Calendar') : null}
      {features.forecast ? link('/forecast', 'forecast', 'Forecast') : null}
      {features.forecast && features.afford
        ? link('/forecast#afford', 'shield', 'Afford it?')
        : null}
    </div>
  );
}

function UrgentNotice({ count }: { count: number }) {
  if (!count) return null;
  return (
    <Panel className="flex h-12 max-w-[400px] items-center gap-2 pr-2.5 pl-4 text-negative">
      <Icon name="warning" size={18} />
      <span className="flex-1 font-medium">
        {count} urgent warning{count === 1 ? '' : 's'}
      </span>
      <Button variant="on-soft" size="sm" asChild>
        <Link to="/insights">See why</Link>
      </Button>
    </Panel>
  );
}

/** Reminder to check what an AI assistant recorded today. */
function AiAddedToday() {
  const today = useToday();
  const timezone = useTimezone();
  const list = useTransactions({ tag: AI_TAG }, 100);
  const count = countAiAddedOn(list.data?.pages[0]?.items ?? [], today, timezone);
  if (!count) return null;
  return (
    <Panel className="flex h-12 max-w-[400px] items-center gap-2 pr-2.5 pl-4">
      <AiBadge />
      <span className="flex-1 truncate">
        {count} {count === 1 ? 'entry' : 'entries'} added today
      </span>
      <Button variant="on-soft" size="sm" asChild>
        <Link to="/transactions">Review</Link>
      </Button>
    </Panel>
  );
}

function AccountsPreview() {
  const accounts = useAccounts();
  const features = useFeatures();
  const open = (accounts.data ?? []).filter((a) => !a.archived);
  if (!open.length) return null;
  return (
    <section>
      <SectionTitle
        right={
          features.accounts ? (
            <Link to="/accounts" className="text-[13px] font-semibold underline underline-offset-3">
              See all
            </Link>
          ) : null
        }
      >
        Accounts
      </SectionTitle>
      <ul>
        {open.slice(0, 4).map((a) => (
          <ListRow
            key={a.id}
            icon={ACCOUNT_ICON[a.type]}
            title={a.name}
            value={formatMoney(a.balance)}
            to={`/transactions?account=${a.id}`}
          />
        ))}
      </ul>
    </section>
  );
}

/** Next bills. Phones show the first one only; the calendar has the rest. */
function Upcoming({ d }: { d: Dashboard }) {
  const bills = d.upcoming
    .filter((o) => o.direction === 'outflow' && !o.settled && !o.skipped)
    .slice(0, UPCOMING_SHOWN);
  if (!bills.length) return null;
  return (
    <section>
      <SectionTitle>
        <span className="lg:hidden">Next bill</span>
        <span className="hidden lg:inline">Next bills</span>
      </SectionTitle>
      <ul className="max-lg:[&>li:not(:first-child)]:hidden">
        {bills.map((o) => (
          <ListRow
            key={`${o.eventId}:${o.originalDate}`}
            icon="receipt"
            title={o.name}
            details={`${o.overdue ? 'Overdue since' : 'Due'} ${weekdayDate(o.date, d.asOf)}`}
            alert={o.overdue}
            value={formatMoney(o.amount)}
            to="/calendar"
          />
        ))}
      </ul>
    </section>
  );
}

/** There is room for this on a wide screen; on phones it lives on Transactions and Spending. */
function ThisMonth({ d }: { d: Dashboard }) {
  const features = useFeatures();
  const stat = (label: string, value: number) => (
    <div className="min-w-0 flex-1">
      <dt className="text-[12px] leading-4 text-muted">{label}</dt>
      <dd className={value < 0 ? 'tabular font-semibold text-negative' : 'tabular font-semibold'}>
        {formatMoney(value)}
      </dd>
    </div>
  );
  return (
    <section className="hidden lg:block">
      <SectionTitle>This month</SectionTitle>
      <Panel className="mt-2 px-4 py-3">
        <dl className="flex gap-4">
          {stat('Money in', d.month.income)}
          {stat('Money out', d.month.netSpending)}
          {features.budgets && d.budget ? stat('Budget left', d.budget.remaining) : null}
        </dl>
      </Panel>
    </section>
  );
}

function FirstRun() {
  const api = useApi();
  const qc = useQueryClient();
  const me = useMe();
  const load = useMutation({
    mutationFn: () => api.demo.load(),
    onSuccess: async () => {
      await qc.invalidateQueries();
      toast.success('Demo data loaded');
    },
  });
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <PageHeader title="Welcome" />
      <BankCard label="Safe to spend" value={0} />
      <Panel className="flex max-w-[400px] flex-col gap-4 p-4">
        <div>
          <p className="font-semibold">Start with an account</p>
          <p className="mt-1 text-[12px] leading-4 text-muted">
            Add your cash, bank or e-wallet with today&apos;s balance, then record money with the +
            button. Or look around with demo data first; you can remove it in one tap.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" asChild>
            <Link to="/accounts?new=1">Add an account</Link>
          </Button>
          <Button
            variant="on-soft"
            disabled={load.isPending || me.data?.settings.demoMode}
            onClick={() => load.mutate()}
          >
            {load.isPending ? 'Loading…' : 'Load demo data'}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
