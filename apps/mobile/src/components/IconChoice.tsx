import { Pressable, View } from 'react-native';
import { CATEGORY_ICONS } from '@/lib/entryIcons';
import { colors } from '@/lib/theme';
import { Icon } from './Icon';
import { Label } from './ui';

/** Grid of the icons a category can have. */
export function IconChoice({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (icon: string) => void;
}) {
  return (
    <View className="gap-1.5">
      <Label>Icon</Label>
      <View className="flex-row flex-wrap gap-2">
        {Object.entries(CATEGORY_ICONS).map(([key, name]) => {
          const selected = key === value;
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={`${name.replace(/-/g, ' ')} icon`}
              accessibilityState={{ selected }}
              onPress={() => onChange(key)}
              className={`h-11 w-11 items-center justify-center rounded-full ${selected ? 'bg-ink' : 'bg-soft'}`}
            >
              <Icon name={name} size={20} color={selected ? colors.card : colors.ink} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
