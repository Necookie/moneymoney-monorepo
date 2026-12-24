import { formatMoney } from '@mm/finance-engine';
import { Link } from 'react-router';
import { Logo } from './brand';
import { CardArches } from './card-arches';
import { Icon } from './icons/icon';

/** Home's main number on a black bank card. */
export function BankCard({ label, value, to }: { label: string; value: number; to?: string }) {
  const text = formatMoney(value);
  const face = (
    <>
      <CardArches className="absolute inset-0 size-full" />
      <span className="relative flex items-center justify-between">
        <Logo height={20} accent />
        <Icon name="contactless" size={20} />
      </span>
      <span className="relative">
        <span className="block text-[12px] leading-4 text-on-dark">{label}</span>
        <span className="main-number block">
          {text.slice(0, -3)}
          <span className="text-[18px] tracking-[-0.02em] text-on-dark">{text.slice(-3)}</span>
        </span>
      </span>
    </>
  );
  const className =
    'relative flex aspect-[358/226] w-full max-w-[400px] flex-col justify-between overflow-hidden rounded-[20px] bg-ink p-[22px] text-canvas';
  return to ? (
    <Link to={to} className={className}>
      {face}
    </Link>
  ) : (
    <div className={className}>{face}</div>
  );
}
