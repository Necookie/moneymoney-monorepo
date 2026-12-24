import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';
import { useKeyboardVisible } from '@/hooks/useKeyboardVisible';
import { NAV_BAR_HEIGHT, useNavBarBottom } from '@/hooks/useNavBarSpace';
import { colors } from '@/lib/theme';
import { Icon, type IconName } from './Icon';
import { Text } from './ui';

export interface NavTab {
  name: string;
  label: string;
  icon: IconName;
}

/**
 * Floating bar with a centre Add button. Add is an action (it opens the entry screen), not a
 * destination, so it is drawn between the tabs instead of being one. Content scrolls behind the
 * bar: main screens pad their end with `useNavBarSpace()`.
 */
export function NavBar({
  tabs,
  state,
  emitter,
  navigateToTab,
}: BottomTabBarProps & { tabs: readonly NavTab[] }) {
  const bottom = useNavBarBottom();
  const keyboardOpen = useKeyboardVisible();
  if (keyboardOpen) return null;

  const renderTab = (tab: NavTab) => {
    const route = state.routes.find((r) => r.name === tab.name);
    if (!route) return null;
    const focused = state.routes[state.index]?.key === route.key;
    return (
      <Pressable
        key={tab.name}
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: focused }}
        onPress={() => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            Haptics.selectionAsync().catch(() => undefined);
            navigateToTab(route.key);
          }
        }}
        className={`flex-1 items-center justify-center gap-0.5 rounded-full ${focused ? 'bg-soft' : 'active:opacity-60'}`}
        style={{ height: 52 }}
      >
        <Icon
          name={tab.icon}
          size={20}
          color={focused ? colors.ink : colors.muted}
          strokeWidth={focused ? 2 : 1.75}
        />
        <Text
          weight={focused ? 'semibold' : 'regular'}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          maxFontSizeMultiplier={1.1}
          className={`text-2xs ${focused ? 'text-ink' : 'text-muted'}`}
          style={{ letterSpacing: -0.2 }}
        >
          {tab.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      className="absolute flex-row items-center rounded-full border border-border bg-card px-1.5"
      style={{
        left: 14,
        right: 14,
        bottom,
        height: NAV_BAR_HEIGHT,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.14)',
      }}
    >
      <View className="flex-1 flex-row">{tabs.slice(0, 2).map(renderTab)}</View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add"
        hitSlop={4}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
          router.push('/quick-add');
        }}
        className="mx-2 h-12 w-12 items-center justify-center rounded-full bg-accent active:bg-accent-hover"
      >
        <Icon name="plus" size={22} color={colors.accentInk} strokeWidth={2} />
      </Pressable>
      <View className="flex-1 flex-row">{tabs.slice(2).map(renderTab)}</View>
    </View>
  );
}
