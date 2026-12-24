import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useReducedMotion } from 'react-native-reanimated';
import { NAV_BAR_HEIGHT, useNavBarBottom } from '@/hooks/useNavBarSpace';
import { colors } from '@/lib/theme';
import { hideToast, useToast } from '@/lib/toast';
import { Icon } from './Icon';
import { Text } from './ui';

/** Black pill above the navigation bar, e.g. "Expense saved · Undo". */
export function ToastHost() {
  const toast = useToast();
  const bottom = useNavBarBottom() + NAV_BAR_HEIGHT + 10;
  const still = useReducedMotion();

  useEffect(() => {
    if (toast) AccessibilityInfo.announceForAccessibility(toast.message);
  }, [toast]);

  if (!toast) return null;
  const { action } = toast;
  return (
    <Animated.View
      key={toast.id}
      entering={still ? undefined : FadeInDown.duration(180)}
      exiting={still ? undefined : FadeOutDown.duration(140)}
      style={{ position: 'absolute', left: 16, right: 16, bottom }}
    >
      <View className="h-11 flex-row items-center gap-2.5 rounded-full bg-ink pl-4 pr-1">
        <Icon name="check" size={18} color={colors.card} strokeWidth={2} />
        <Text className="flex-1 text-card" numberOfLines={1}>
          {toast.message}
        </Text>
        {action ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              hideToast();
              void action.run();
            }}
            className="h-11 justify-center px-3 active:opacity-60"
          >
            <Text weight="semibold" className="text-card">
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}
