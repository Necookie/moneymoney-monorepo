import * as Haptics from 'expo-haptics';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { applyKey } from '@/lib/amountInput';
import { Icon } from './Icon';
import { Text } from './ui';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const;

/** Flat number keys. Holding delete clears the amount. */
export function Keypad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  // Shorter keys on small phones leave room for the rest of the form.
  const keyHeight = useWindowDimensions().height < 700 ? 44 : 50;
  return (
    <View className="flex-row flex-wrap">
      {KEYS.map((k) => (
        <Pressable
          key={k}
          accessibilityRole="button"
          accessibilityLabel={k === 'del' ? 'Delete digit' : k === '.' ? 'Decimal point' : k}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
            onChange(applyKey(value, k));
          }}
          onLongPress={k === 'del' ? () => onChange('') : undefined}
          className="w-1/3 items-center justify-center rounded-input active:bg-soft"
          style={{ height: keyHeight }}
        >
          {k === 'del' ? (
            <Icon name="backspace" size={22} />
          ) : (
            <Text
              weight="medium"
              tabular
              className="text-xl"
              style={{ fontSize: 20, letterSpacing: 0 }}
              maxFontSizeMultiplier={1.3}
            >
              {k}
            </Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}
