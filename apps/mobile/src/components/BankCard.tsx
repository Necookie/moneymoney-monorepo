import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { splitMoney } from '@/lib/moneyParts';
import { colors } from '@/lib/theme';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { Skeleton, Text } from './ui';

/** Proportions of a real card at the width it was drawn for. */
const WIDTH = 358;
const HEIGHT = 226;

/** Nested line arches: the "m" of the logo, opening from the bottom edge. */
const ARCH_X = 260;
const ARCH_Y = 150;
const ARCHES = [
  { radius: 14, opacity: 1 },
  { radius: 30, opacity: 0.8 },
  { radius: 46, opacity: 0.6 },
  { radius: 62, opacity: 0.42 },
  { radius: 78, opacity: 0.28 },
] as const;

function CardArt() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMaxYMax slice"
      style={{ position: 'absolute' }}
    >
      {ARCHES.map(({ radius: r, opacity }) => (
        <Path
          key={r}
          d={`M${ARCH_X - r} ${HEIGHT}V${ARCH_Y}a${r} ${r} 0 0 1 ${2 * r} 0V${HEIGHT}`}
          stroke={colors.accent}
          strokeWidth={1.5}
          strokeOpacity={opacity}
          fill="none"
        />
      ))}
    </Svg>
  );
}

/** Home's main number on a black bank card. */
export function BankCard({
  label,
  value,
  onPress,
  accessibilityHint,
}: {
  label: string;
  /** Centavos; undefined while loading. */
  value: number | undefined;
  onPress?: () => void;
  accessibilityHint?: string;
}) {
  const parts = value === undefined ? null : splitMoney(value);
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'summary'}
      accessibilityLabel={parts ? `${label}, ${parts.whole}${parts.cents}` : `${label}, loading`}
      accessibilityHint={accessibilityHint}
      disabled={!onPress}
      onPress={onPress}
      className="overflow-hidden bg-ink active:opacity-90"
      style={{ aspectRatio: WIDTH / HEIGHT, borderRadius: 20, padding: 22 }}
    >
      <CardArt />
      <View className="flex-1 justify-between">
        <View className="flex-row items-center justify-between">
          <Logo height={20} color={colors.card} periodColor={colors.accent} />
          <Icon name="contactless" size={20} color={colors.card} strokeWidth={1.5} />
        </View>
        <View>
          <Text className="text-xs text-on-dark">{label}</Text>
          {parts ? (
            <Text
              weight="semibold"
              tabular
              className="text-3xl text-card"
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {parts.whole}
              <Text weight="semibold" tabular className="text-xl text-on-dark">
                {parts.cents}
              </Text>
            </Text>
          ) : (
            <Skeleton className="my-1 h-7 w-40 bg-muted" />
          )}
        </View>
      </View>
    </Pressable>
  );
}
