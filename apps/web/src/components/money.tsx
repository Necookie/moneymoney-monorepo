import { formatMoney, formatMoneyCompact } from '@mm/finance-engine';
import type { Confidence } from '@mm/types';
import { cn } from '@/lib/utils';
import { CONFIDENCE_LABEL } from '@/lib/format';
import { Badge, type BadgeTone } from './ui/misc';

type Tone = 'auto' | 'neutral' | 'positive' | 'negative' | 'muted';

/** Money value in tabular figures; `tone="auto"` colours negatives (true minus via formatMoney). */
export function Money({
  value,
  tone = 'neutral',
  signed,
  compact,
  className,
}: {
  value: number;
  tone?: Tone;
  signed?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const color =
    tone === 'auto'
      ? value < 0
        ? 'text-negative'
        : undefined
      : tone === 'positive'
        ? 'font-semibold'
        : tone === 'negative'
          ? 'text-negative'
          : tone === 'muted'
            ? 'text-muted'
            : undefined;
  return (
    <span className={cn('tabular whitespace-nowrap', color, className)}>
      {compact ? formatMoneyCompact(value) : formatMoney(value, { signed })}
    </span>
  );
}

const CONFIDENCE_TONE: Record<Confidence, BadgeTone> = {
  confirmed: 'positive',
  likely: 'info',
  uncertain: 'outline',
};

export function ConfidenceChip({ confidence }: { confidence: Confidence }) {
  return <Badge tone={CONFIDENCE_TONE[confidence]}>{CONFIDENCE_LABEL[confidence]}</Badge>;
}
