import { formatMoney } from '@mm/finance-engine';
import type { ReactNode } from 'react';
import { errorMessage, isApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from './icons/icon';
import { useOpenMenu } from './shell/menu-context';
import { Button } from './ui/button';
import { Skeleton } from './ui/misc';

/** Error panel that always shows the API request id (for support/log correlation). */
export function ErrorState({
  error,
  onRetry,
  title = "Couldn't load this",
  className,
  compact,
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  className?: string;
  compact?: boolean;
}) {
  const requestId = isApiError(error) ? error.requestId : undefined;
  const status = isApiError(error) ? error.status : undefined;
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-start gap-3 rounded-card bg-soft',
        compact ? 'p-4' : 'p-6',
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon name="alertCircle" className="mt-0.5 text-negative" />
        <div className="min-w-0">
          <p className="font-medium text-ink">{title}</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            {status === 0
              ? `${errorMessage(error)}. Check your connection and try again.`
              : errorMessage(error)}
          </p>
          {requestId ? (
            <p className="mt-1 font-mono text-[11px] text-muted select-all">
              Request ID: {requestId}
            </p>
          ) : null}
        </div>
      </div>
      {onRetry ? (
        <Button variant="on-soft" size="sm" onClick={onRetry}>
          <Icon name="refresh" size={14} />
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  icon = 'sparkles',
  title,
  description,
  action,
  className,
}: {
  icon?: IconName;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-6 py-10 text-center',
        className,
      )}
    >
      <Icon name={icon} size={28} className="text-muted" />
      <div>
        <p className="font-medium">{title}</p>
        {description ? (
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3', className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

/**
 * Same header on every page: title on the left. Phones get the menu button on the right and the
 * actions below; wider screens get the actions on the right.
 */
export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  const openMenu = useOpenMenu();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <h1 className="min-w-0 flex-1 truncate text-[22px] leading-11 font-semibold tracking-[-0.035em]">
        {title}
      </h1>
      {openMenu ? (
        <Button size="icon" aria-label="Open menu" onClick={openMenu} className="lg:hidden">
          <Icon name="menu" size={20} />
        </Button>
      ) : null}
      {actions ? (
        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">{actions}</div>
      ) : null}
    </div>
  );
}

/** The one big figure of a page: label, amount with small gray centavos, caption. */
export function MainNumber({
  label,
  value,
  signed,
  caption,
}: {
  label: string;
  /** Centavos; undefined while loading. */
  value: number | undefined;
  signed?: boolean;
  caption?: ReactNode;
}) {
  const text = value === undefined ? null : formatMoney(value, { signed });
  return (
    <div>
      <div className="text-[12px] leading-4 text-muted">{label}</div>
      {text ? (
        <p className="main-number">
          {text.slice(0, -3)}
          <span className="text-[18px] tracking-[-0.02em] text-muted">{text.slice(-3)}</span>
        </p>
      ) : (
        <Skeleton className="my-1 h-7 w-40" />
      )}
      {caption ? <div className="text-[12px] leading-4 text-muted">{caption}</div> : null}
    </div>
  );
}

/** Heading of a group of rows, with an optional total or link on the right. */
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-3">
      <h2 className="font-semibold">{children}</h2>
      {right}
    </div>
  );
}

export function RoundIcon({ name, size = 36 }: { name: IconName; size?: 36 | 48 }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-soft"
      style={{ width: size, height: size }}
    >
      <Icon name={name} size={size === 48 ? 20 : 18} />
    </span>
  );
}

/** Small "Planned — affects projections only" note (financial honesty rule #3). */
export function ProjectionNote({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <p className={cn('flex items-center gap-1.5 text-[12px] leading-4 text-muted', className)}>
      <Icon name="info" size={14} />
      {children ?? 'Planned items change projections only, never your actual balance.'}
    </p>
  );
}
