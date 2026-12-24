import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const NAV_BAR_HEIGHT = 64;

/** Distance of the floating bar from the bottom edge, clear of the system navigation. */
export function useNavBarBottom(): number {
  const insets = useSafeAreaInsets();
  return Math.max(20, insets.bottom + 8);
}

/** Bottom padding a main screen needs so its last row can scroll clear of the floating bar. */
export function useNavBarSpace(): number {
  return useNavBarBottom() + NAV_BAR_HEIGHT + 24;
}
