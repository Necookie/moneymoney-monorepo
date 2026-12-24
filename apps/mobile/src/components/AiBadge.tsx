import { View } from 'react-native';
import { Text } from './ui';

/** Marks an entry an AI assistant added, so it can be checked. */
export function AiBadge() {
  return (
    <View
      accessible
      accessibilityLabel="Added by AI"
      className="rounded-[5px] border border-ink px-1"
    >
      <Text weight="semibold" className="text-2xs">
        AI
      </Text>
    </View>
  );
}
