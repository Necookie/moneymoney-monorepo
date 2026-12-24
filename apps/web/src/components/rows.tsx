import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import type { IconName } from './icons/icon';
import { RoundIcon } from './states';

/** Flat row: round icon, title over details, value on the right. */
export function ListRow({
  icon,
  title,
  details,
  value,
  to,
  alert,
  action,
}: {
  icon: IconName;
  title: ReactNode;
  details?: ReactNode;
  value?: ReactNode;
  to?: string;
  /** The details say something is wrong (overdue). */
  alert?: boolean;
  /** Button after the value, outside the link. */
  action?: ReactNode;
}) {
  const body = (
    <>
      <RoundIcon name={icon} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{title}</span>
        {details ? (
          <span
            className={cn(
              'block truncate text-[12px] leading-4',
              alert ? 'text-negative' : 'text-muted',
            )}
          >
            {details}
          </span>
        ) : null}
      </span>
      {value ? <span className="tabular shrink-0 font-semibold">{value}</span> : null}
    </>
  );
  const className = cn(
    'flex min-w-0 flex-1 items-center gap-3 rounded-input',
    details ? 'min-h-14' : 'min-h-12',
  );
  return (
    <li className="flex items-center gap-2">
      {to ? (
        <Link to={to} className={cn(className, '-mx-2 px-2 transition-colors hover:bg-soft')}>
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
      {action}
    </li>
  );
}

/** Small "AI" tag on entries an assistant added, so they can be checked. */
export function AiBadge() {
  return (
    <span
      title="Added by AI"
      className="inline-block rounded-[5px] border border-ink px-1 text-[11px] leading-[15px] font-semibold"
    >
      AI
    </span>
  );
}
