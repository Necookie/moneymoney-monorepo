import { type ReactNode } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts } from '@/lib/theme';
import { Icon, type IconName } from '../Icon';
import { Divider, Text } from '../ui';

/** Gray panel of rows with thin lines between them. */
export function RowPanel({ children }: { children: ReactNode[] }) {
  const rows = children.filter(Boolean);
  return (
    <View className="rounded-card bg-soft px-3.5">
      {rows.map((row, i) => (
        <View key={i}>
          {i > 0 ? <Divider /> : null}
          {row}
        </View>
      ))}
    </View>
  );
}

const Chevron = () => <Icon name="chevron-right" size={16} color={colors.muted} strokeWidth={2} />;

/** Label on the left, value on the right (Add), or label above value when `stacked` (Edit). */
export function PanelRow({
  icon,
  label,
  value,
  placeholder,
  stacked,
  onPress,
}: {
  icon: IconName;
  label: string;
  value: string | null;
  placeholder?: string;
  stacked?: boolean;
  /** Read-only without it. */
  onPress?: () => void;
}) {
  const shown = value ?? placeholder ?? '';
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label}, ${shown}`}
      disabled={!onPress}
      onPress={onPress}
      className="flex-row items-center gap-3 active:opacity-60"
      style={{ minHeight: stacked ? 56 : 48 }}
    >
      <Icon name={icon} size={20} />
      {stacked ? (
        <View className="flex-1">
          <Text className="text-xs text-muted">{label}</Text>
          <Text weight="medium" className={value ? 'text-ink' : 'text-muted'} numberOfLines={1}>
            {shown}
          </Text>
        </View>
      ) : (
        <>
          <Text className="text-muted">{label}</Text>
          <Text
            weight="medium"
            className={`flex-1 text-right ${value ? 'text-ink' : 'text-muted'}`}
            numberOfLines={1}
          >
            {shown}
          </Text>
        </>
      )}
      {onPress ? <Chevron /> : null}
    </Pressable>
  );
}

/** Same row, typed into directly. */
export function PanelInput({
  icon,
  label,
  stacked,
  ...input
}: TextInputProps & { icon: IconName; label: string; stacked?: boolean }) {
  const field = (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={colors.muted}
      className={`text-base text-ink ${stacked ? '' : 'flex-1 text-right'}`}
      style={{ fontFamily: fonts.medium, paddingVertical: stacked ? 0 : 12, paddingHorizontal: 0 }}
      {...input}
    />
  );
  return (
    <View
      className="flex-row items-center gap-3"
      style={{ minHeight: stacked ? 56 : 48, paddingVertical: stacked ? 8 : 0 }}
    >
      <Icon name={icon} size={20} />
      {stacked ? (
        <View className="flex-1">
          <Text className="text-xs text-muted">{label}</Text>
          {field}
        </View>
      ) : (
        <>
          <Text className="text-muted">{label}</Text>
          {field}
        </>
      )}
    </View>
  );
}

/** From and To with a swap button between them. */
export function TransferPanel({
  from,
  to,
  onFrom,
  onTo,
  onSwap,
}: {
  from: string | null;
  to: string | null;
  onFrom: () => void;
  onTo: () => void;
  onSwap: () => void;
}) {
  const side = (label: string, value: string | null, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${value ?? 'choose account'}`}
      onPress={onPress}
      className="justify-center pr-14 active:opacity-60"
      style={{ minHeight: 60 }}
    >
      <Text className="text-xs text-muted">{label}</Text>
      <Text weight="medium" className={value ? 'text-ink' : 'text-muted'} numberOfLines={1}>
        {value ?? 'Choose account'}
      </Text>
    </Pressable>
  );
  return (
    <View className="justify-center rounded-card bg-soft px-3.5">
      {side('From', from, onFrom)}
      <Divider />
      {side('To', to, onTo)}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Swap accounts"
        onPress={onSwap}
        className="absolute right-3.5 h-11 w-11 items-center justify-center rounded-full bg-card active:opacity-60"
      >
        <Icon name="arrow-up-down" size={20} />
      </Pressable>
    </View>
  );
}
