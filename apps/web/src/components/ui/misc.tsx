import { cva, type VariantProps } from 'class-variance-authority';
import { Switch as SwitchPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div aria-hidden className={cn('animate-pulse rounded-input bg-soft', className)} {...props} />
  );
}

export const badgeVariants = cva(
  'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] leading-4 font-medium',
  {
    variants: {
      // Status is always spelled out in words; only `negative` adds colour.
      tone: {
        neutral: 'bg-soft text-ink',
        outline: 'border border-border-strong text-muted',
        positive: 'bg-soft text-ink',
        negative: 'bg-soft text-negative',
        warning: 'bg-soft text-ink',
        info: 'bg-soft text-ink',
        dark: 'bg-ink text-canvas',
        ai: 'rounded-[5px] border border-ink px-1 py-0 font-semibold text-ink',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

export function Badge({
  className,
  tone,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

const BAR_TONE = {
  ink: 'bg-ink',
  positive: 'bg-positive',
  warning: 'bg-warning',
  negative: 'bg-negative',
  muted: 'bg-subtle',
} as const;
export type BarTone = keyof typeof BAR_TONE;

/** Determinate bar; `value` 0–100 (higher renders full). `marker` draws a pace tick. */
export function ProgressBar({
  value,
  tone = 'ink',
  marker,
  label,
  className,
}: {
  value: number;
  tone?: BarTone;
  marker?: number | null;
  label: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-border', className)}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-200', BAR_TONE[tone])}
        style={{ width: `${clamped}%` }}
      />
      {marker !== null && marker !== undefined ? (
        <div
          aria-hidden
          className="absolute top-0 h-full w-0.5 bg-card ring-1 ring-ink"
          style={{ left: `calc(${Math.max(0, Math.min(100, marker))}% - 1px)` }}
        />
      ) : null}
    </div>
  );
}

export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-border-strong transition-colors data-[state=checked]:bg-ink disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-[22px] translate-x-0.5 rounded-full bg-card transition-transform data-[state=checked]:translate-x-[22px]" />
    </SwitchPrimitive.Root>
  );
}

/** One choice on a gray track; the chosen one is a solid black pill. Keyboard accessible as a radio group. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  size = 'md',
}: {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<{ value: T; label: string; count?: number | string }>;
  label: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'inline-flex max-w-full overflow-x-auto rounded-full bg-soft p-[3px]',
        className,
      )}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const idx = options.findIndex((o) => o.value === value);
        const next =
          options[(idx + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length];
        if (next) {
          onChange(next.value);
          const btn = e.currentTarget.querySelector<HTMLButtonElement>(
            `[data-value="${CSS.escape(next.value)}"]`,
          );
          btn?.focus();
        }
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            data-value={o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 justify-center rounded-full whitespace-nowrap transition-colors',
              size === 'sm' ? 'h-8 px-3.5 text-[12px]' : 'h-[38px] flex-1 px-4 text-[13px]',
              active ? 'bg-ink font-semibold text-canvas' : 'text-ink hover:bg-border',
            )}
          >
            {o.label}
            {o.count !== undefined ? (
              <span
                className={cn('tabular text-[11px]', active ? 'text-canvas/70' : 'text-subtle')}
              >
                {o.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Choice pills: outlined, solid black when chosen. */
export function Pills<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<{ value: T; label: string }>;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative h-8 cursor-pointer rounded-full border px-3.5 text-[12px] transition-colors before:absolute before:inset-x-0 before:-inset-y-1.5',
              active
                ? 'border-ink bg-ink font-semibold text-canvas'
                : 'border-border-strong text-ink hover:bg-soft',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
