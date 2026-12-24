import * as Haptics from 'expo-haptics';
import { type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text as RNText,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps as RNTextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatMoney } from '@/lib/format';
import { splitMoney } from '@/lib/moneyParts';
import { colors, fonts } from '@/lib/theme';
import { Icon, type IconName } from './Icon';

// ── Typography ───────────────────────────────────────────────────────────────────────────────

type Weight = keyof typeof fonts;

export interface TextProps extends Omit<RNTextProps, 'style' | 'children'> {
  children?: ReactNode;
  className?: string;
  weight?: Weight;
  /** Tabular figures (always on for money). */
  tabular?: boolean;
  style?: StyleProp<TextStyle>;
}

/**
 * NativeWind resolves conflicting utilities by stylesheet order, not by their order in
 * `className`, so defaults must only be added when the caller did not choose a value.
 */
const TEXT_COLOR_RE =
  /(^|\s)text-(ink|ink-soft|muted|subtle|card|canvas|accent|accent-ink|positive|negative|warning|info|projection|on-dark)(\s|$)/;
const TEXT_SIZE_RE = /(^|\s)text-(2xs|xs|sm|base|lg|xl|2xl|3xl|4xl|display)(\s|$)/;
export const hasTextColor = (cls = '') => TEXT_COLOR_RE.test(cls);
const hasTextSize = (cls = '') => TEXT_SIZE_RE.test(cls);

export function Text({
  children,
  className,
  weight = 'regular',
  tabular,
  style,
  ...rest
}: TextProps) {
  return (
    <RNText
      className={`${hasTextColor(className) ? '' : 'text-ink'} ${hasTextSize(className) ? '' : 'text-base'} ${className ?? ''}`}
      style={[
        { fontFamily: fonts[weight] },
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
      {...rest}
    >
      {children}
    </RNText>
  );
}

/** Small gray label above a field, a day of entries or a figure. */
export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Text
      weight="medium"
      className={`text-xs ${hasTextColor(className) ? '' : 'text-muted'} ${className ?? ''}`}
    >
      {children}
    </Text>
  );
}

/** Heading of a group of rows, with an optional total or link on the right. */
export function SectionTitle({
  children,
  right,
  className,
}: {
  children: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <View className={`min-h-6 flex-row items-center justify-between ${className ?? ''}`}>
      <Text weight="semibold" accessibilityRole="header">
        {children}
      </Text>
      {typeof right === 'string' ? (
        <Text weight="semibold" tabular>
          {right}
        </Text>
      ) : (
        right
      )}
    </View>
  );
}

export interface MoneyProps {
  value: number;
  className?: string;
  weight?: Weight;
  signed?: boolean;
  /** Colour by sign using financial meaning colours. */
  tone?: 'auto' | 'ink' | 'muted' | 'positive' | 'negative';
  compactZeroCents?: boolean;
}

export function Money({
  value,
  className,
  weight = 'semibold',
  signed,
  tone = 'ink',
  compactZeroCents,
}: MoneyProps) {
  const toneClass = hasTextColor(className)
    ? ''
    : tone === 'auto'
      ? value < 0
        ? 'text-negative'
        : value > 0 && signed
          ? 'text-positive'
          : 'text-ink'
      : {
          ink: 'text-ink',
          muted: 'text-muted',
          positive: 'text-positive',
          negative: 'text-negative',
        }[tone];
  return (
    <Text weight={weight} tabular className={`${toneClass} ${className ?? ''}`} numberOfLines={1}>
      {formatMoney(value, { signed, compactZeroCents })}
    </Text>
  );
}

/** The one big figure of a screen: label, 28px amount with small gray centavos, caption. */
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
  const parts = value === undefined ? null : splitMoney(value, { signed });
  return (
    <View>
      <Text className="text-xs text-muted">{label}</Text>
      {parts ? (
        <Text weight="semibold" tabular className="text-3xl" numberOfLines={1} adjustsFontSizeToFit>
          {parts.whole}
          <Text weight="semibold" tabular className="text-xl text-muted">
            {parts.cents}
          </Text>
        </Text>
      ) : (
        <Skeleton className="my-1 h-7 w-40" />
      )}
      {typeof caption === 'string' ? (
        <Text className="text-xs text-muted">{caption}</Text>
      ) : (
        caption
      )}
    </View>
  );
}

// ── Layout ───────────────────────────────────────────────────────────────────────────────────

/** Outlined group on the white background; `soft` is a flat gray panel instead. */
export function Card({
  children,
  className,
  style,
  soft,
}: {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  soft?: boolean;
}) {
  return (
    <View
      className={`rounded-card p-4 ${soft ? 'bg-soft' : 'border border-border bg-card'} ${className ?? ''}`}
      style={style}
    >
      {children}
    </View>
  );
}

export function Divider({ className }: { className?: string }) {
  return <View className={`h-px bg-border ${className ?? ''}`} />;
}

export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <View className={`flex-row items-center ${className ?? ''}`}>{children}</View>;
}

// ── Controls ─────────────────────────────────────────────────────────────────────────────────

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  /**
   * One `primary` per screen. `ghost` is a plain text button, `link` an underlined one for quiet
   * destructive openers. `danger` is only for the button that finally deletes something.
   */
  variant?: 'primary' | 'secondary' | 'ghost' | 'link' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

const BUTTON_STYLES = {
  primary: { box: 'bg-accent', text: 'text-accent-ink', icon: colors.accentInk },
  secondary: { box: 'bg-soft', text: 'text-ink', icon: colors.ink },
  ghost: { box: 'bg-transparent', text: 'text-ink', icon: colors.ink },
  link: { box: 'bg-transparent', text: 'text-ink underline', icon: colors.ink },
  danger: { box: 'bg-negative', text: 'text-card', icon: colors.card },
} as const;
/** Disabled is an empty outline, so it can't be mistaken for a real button. */
const BUTTON_DISABLED = {
  box: 'border border-dashed border-border-strong bg-transparent',
  text: 'text-muted',
  icon: colors.muted,
} as const;

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  className,
}: ButtonProps) {
  const styles = disabled && !loading ? BUTTON_DISABLED : BUTTON_STYLES[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        Haptics.selectionAsync().catch(() => undefined);
        onPress?.();
      }}
      className={`h-12 flex-row items-center justify-center gap-2 rounded-button px-5 ${styles.box} ${loading ? 'opacity-60' : 'active:opacity-80'} ${className ?? ''}`}
    >
      {loading ? (
        <ActivityIndicator color={styles.icon} />
      ) : icon ? (
        <Icon name={icon} size={18} color={styles.icon} />
      ) : null}
      <Text weight="semibold" className={styles.text} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** 30px pill inside a 44px tap area, for actions that sit in a row. `onSoft` = on a gray panel. */
export function SmallButton({
  label,
  onPress,
  onSoft,
  disabled,
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  onSoft?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`h-11 justify-center ${disabled ? 'opacity-50' : 'active:opacity-60'}`}
    >
      <View
        className={`justify-center rounded-full px-3 ${onSoft ? 'bg-card' : 'bg-soft'}`}
        style={{ height: 30 }}
      >
        <Text weight="semibold" className="text-xs">
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** 40px round button inside a 44px tap area. `plain` drops the gray circle. */
export function IconButton({
  icon,
  label,
  onPress,
  className,
  color,
  plain,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  className?: string;
  color?: string;
  plain?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={onPress}
      className={`h-11 w-11 items-center justify-center active:opacity-60 ${className ?? ''}`}
    >
      <View
        className={`h-10 w-10 items-center justify-center rounded-full ${plain ? '' : 'bg-soft'}`}
      >
        <Icon name={icon} size={20} color={color} />
      </View>
    </Pressable>
  );
}

/** Round gray holder for the icon at the start of a row. */
export function RoundIcon({
  name,
  size = 36,
  onSoft,
}: {
  name: IconName;
  size?: 36 | 48;
  onSoft?: boolean;
}) {
  return (
    <View
      className={`items-center justify-center rounded-full ${onSoft ? 'bg-card' : 'bg-soft'}`}
      style={{ width: size, height: size }}
    >
      <Icon name={name} size={size === 48 ? 20 : 18} />
    </View>
  );
}

/**
 * Choice pill (32px in a 44px tap area), or a small status tag when it has no `onPress`.
 * Status is always spelled out in the label; only `negative` adds colour.
 */
export function Chip({
  label,
  selected,
  onPress,
  tone,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'positive' | 'warning' | 'negative' | 'muted';
}) {
  if (!onPress) {
    return (
      <View className="rounded-full bg-soft px-2.5 py-1">
        <Text
          weight="medium"
          className={`text-xs ${tone === 'negative' ? 'text-negative' : tone === 'muted' ? 'text-muted' : 'text-ink'}`}
        >
          {label}
        </Text>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      className="h-11 justify-center active:opacity-60"
    >
      <View
        className={`h-8 justify-center rounded-full border px-3.5 ${selected ? 'border-ink bg-ink' : 'border-border-strong bg-card'}`}
      >
        <Text
          weight={selected ? 'semibold' : 'regular'}
          className={`text-xs ${selected ? 'text-card' : 'text-ink'}`}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** Two to four choices on a gray track; the chosen one is a solid black pill. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View className="h-11 flex-row rounded-full bg-soft px-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              Haptics.selectionAsync().catch(() => undefined);
              onChange(o.value);
            }}
            className="h-11 flex-1 py-[3px]"
          >
            <View
              className={`flex-1 items-center justify-center rounded-full ${active ? 'bg-ink' : ''}`}
            >
              <Text
                weight={active ? 'semibold' : 'regular'}
                numberOfLines={1}
                className={`text-sm ${active ? 'text-card' : 'text-ink'}`}
              >
                {o.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({
  label,
  hint,
  error,
  className,
  ...input
}: TextInputProps & { label?: string; hint?: string; error?: string | null; className?: string }) {
  return (
    <View className={`gap-1.5 ${className ?? ''}`}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.subtle}
        className={`min-h-12 rounded-input border bg-card px-4 py-3 text-base text-ink ${error ? 'border-negative' : 'border-border-strong'}`}
        style={{ fontFamily: fonts.regular }}
        {...input}
      />
      {error ? <Text className="text-xs text-negative">{error}</Text> : null}
      {!error && hint ? <Text className="text-xs text-muted">{hint}</Text> : null}
    </View>
  );
}

export function Toggle({
  value,
  onChange,
  disabled,
  label,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      hitSlop={8}
      className={`h-7 w-12 justify-center rounded-full px-[3px] ${value ? 'bg-ink' : 'bg-border-strong'} ${disabled ? 'opacity-40' : ''}`}
    >
      <View
        className="h-[22px] w-[22px] rounded-full bg-card"
        style={{ alignSelf: value ? 'flex-end' : 'flex-start' }}
      />
    </Pressable>
  );
}

// ── Feedback ─────────────────────────────────────────────────────────────────────────────────

/** Notice on a soft-gray panel. Only `negative` is coloured; the icon and words do the rest. */
export function Banner({
  tone = 'info',
  icon,
  title,
  body,
  action,
}: {
  tone?: 'info' | 'warning' | 'negative' | 'positive' | 'neutral';
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  const color = tone === 'negative' ? colors.negative : colors.ink;
  return (
    <View className="flex-row gap-3 rounded-card bg-soft px-4 py-3">
      {icon ? <Icon name={icon} size={20} color={color} /> : null}
      <View className="flex-1">
        <Text weight="medium" style={{ color }}>
          {title}
        </Text>
        {body ? <Text className="text-xs text-muted">{body}</Text> : null}
        {action ? <View className="flex-row gap-2">{action}</View> : null}
      </View>
    </View>
  );
}

export function EmptyState({
  icon = 'sparkles',
  title,
  body,
  action,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <View className="items-center gap-2 px-6 py-10">
      <Icon name={icon} size={28} color={colors.muted} />
      <Text weight="semibold" className="text-center text-lg">
        {title}
      </Text>
      {body ? <Text className="text-center text-sm text-muted">{body}</Text> : null}
      {action ? <View className="mt-2">{action}</View> : null}
    </View>
  );
}

export function Skeleton({ className }: { className?: string }) {
  const cls = className ?? 'h-4 w-full';
  return <View className={`rounded-input ${/(^|\s)bg-/.test(cls) ? '' : 'bg-hover'} ${cls}`} />;
}

export function ErrorCard({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Banner
      tone="negative"
      icon="circle-alert"
      title="Couldn't load this"
      body={message}
      action={onRetry ? <SmallButton label="Try again" onSoft onPress={onRetry} /> : null}
    />
  );
}

export function ProgressBar({
  value,
  over,
}: {
  /** 0..1 (clamped) */
  value: number;
  /** Past the limit: the bar turns red. */
  over?: boolean;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View className="h-1.5 overflow-hidden rounded-full bg-border">
      <View
        className={`h-1.5 rounded-full ${over ? 'bg-negative' : 'bg-ink'}`}
        style={{ width: `${pct}%` }}
      />
    </View>
  );
}

// ── Bottom sheet (Modal) ─────────────────────────────────────────────────────────────────────

export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <Pressable accessibilityLabel="Close" className="flex-1 bg-black/60" onPress={onClose} />
        <View className="bg-black/60" style={{ maxHeight: '88%' }}>
          <View
            className="rounded-t-card-lg bg-canvas px-4 pt-2"
            style={{ paddingBottom: Math.max(insets.bottom + 8, 24), flexShrink: 1 }}
          >
            <View className="mb-2 h-1 w-9 self-center rounded-full bg-border" />
            <Row className="mb-2 justify-between">
              <Text weight="semibold" className="flex-1 text-xl" accessibilityRole="header">
                {title}
              </Text>
              <IconButton icon="x" label="Close" onPress={onClose} className="-mr-0.5" />
            </Row>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-3 pb-1">
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Asks once more before something is deleted or lost. */
export function ConfirmSheet({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  busy,
  tone = 'danger',
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  busy?: boolean;
  /** Red is for deleting; use `neutral` when nothing recorded is lost. */
  tone?: 'danger' | 'neutral';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        accessibilityLabel={cancelLabel}
        className="flex-1 bg-black/60"
        onPress={onCancel}
      />
      <View className="bg-black/60">
        <View
          accessibilityRole="alert"
          className="gap-3 rounded-t-card-lg bg-canvas px-4 pt-2"
          style={{ paddingBottom: Math.max(insets.bottom + 8, 24) }}
        >
          <View className="h-1 w-9 self-center rounded-full bg-border" />
          <View className="items-center gap-1.5 pb-2 pt-3">
            <Text weight="semibold" className="text-center text-lg">
              {title}
            </Text>
            <Text className="text-center text-muted">{body}</Text>
          </View>
          <Button
            label={confirmLabel}
            variant={tone === 'danger' ? 'danger' : 'secondary'}
            loading={busy}
            onPress={onConfirm}
          />
          <Button label={cancelLabel} variant="ghost" onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}

export function ListRow({
  title,
  subtitle,
  right,
  icon,
  onPress,
  chevron = !!onPress,
  alert,
}: {
  title: string;
  subtitle?: string;
  /** The subtitle says something is wrong (overdue). */
  alert?: boolean;
  right?: ReactNode;
  icon?: IconName;
  onPress?: () => void;
  chevron?: boolean;
}) {
  const body = (
    <View className={`flex-row items-center gap-3 ${subtitle ? 'min-h-14 py-2' : 'min-h-12 py-1'}`}>
      {icon ? <RoundIcon name={icon} /> : null}
      <View className="flex-1">
        <Text weight="medium" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className={`text-xs ${alert ? 'text-negative' : 'text-muted'}`} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {typeof right === 'string' ? (
        <Text weight="semibold" tabular>
          {right}
        </Text>
      ) : (
        right
      )}
      {chevron ? (
        <Icon name="chevron-right" size={16} color={colors.muted} strokeWidth={2} />
      ) : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="active:opacity-60">
      {body}
    </Pressable>
  );
}
