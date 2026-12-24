import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { colors } from '@/lib/theme';
import { syncNow, useSyncStatus, type SyncStatus } from '@/lib/sync/runtime';
import { Icon, type IconName } from './Icon';
import { Text } from './ui';

export interface SyncDisplay {
  label: string;
  icon: IconName;
  tone: 'positive' | 'warning' | 'negative' | 'muted';
}

/** One honest summary of the sync state. Never says "Synced" while anything is unacknowledged. */
export function describeSync(s: SyncStatus): SyncDisplay {
  if (!s.online) {
    return {
      label: s.pending ? `Offline · ${s.pending} pending` : 'Offline',
      icon: 'offline',
      tone: 'muted',
    };
  }
  if (s.running) return { label: 'Syncing…', icon: 'refresh', tone: 'muted' };
  if (s.failed)
    return {
      label: `${s.failed} change${s.failed === 1 ? '' : 's'} not accepted`,
      icon: 'circle-alert',
      tone: 'negative',
    };
  if (s.lastError?.kind === 'forbidden') {
    return { label: 'Access denied', icon: 'lock', tone: 'negative' };
  }
  if (s.lastError?.kind === 'auth')
    return { label: 'Sign in again', icon: 'lock', tone: 'warning' };
  if (s.pending) return { label: `Pending ${s.pending}`, icon: 'cloud-upload', tone: 'warning' };
  if (s.lastError) return { label: 'Sync delayed', icon: 'clock', tone: 'warning' };
  if (!s.lastSyncedAt) return { label: 'Not synced yet', icon: 'clock', tone: 'muted' };
  return { label: 'Synced', icon: 'circle-check', tone: 'positive' };
}

/**
 * Shown under the header only while something needs attention (offline, a rejected change, a
 * sync that keeps failing). Changes that are simply on their way are marked on their own row.
 */
export function SyncNotice() {
  const status = useSyncStatus();
  if (status.online && !status.failed && !status.lastError) return null;
  const d = describeSync(status);
  // Syncing again won't fix a refused change; it has to be opened and corrected or discarded.
  const review = status.online && status.failed > 0;
  return (
    <View className="px-4 pb-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${d.label}. ${review ? 'Review' : 'Sync now'}`}
        onPress={() => {
          if (review) router.navigate('/activity');
          else syncNow({ force: true }).catch(() => undefined);
        }}
        className="h-11 flex-row items-center gap-2 rounded-full bg-soft px-4 active:opacity-60"
      >
        <Icon
          name={d.icon}
          size={16}
          color={d.tone === 'negative' ? colors.negative : colors.ink}
          strokeWidth={2}
        />
        <Text
          weight="medium"
          numberOfLines={1}
          className={`flex-1 text-xs ${d.tone === 'negative' ? 'text-negative' : 'text-ink'}`}
        >
          {d.label}
        </Text>
        {status.online ? (
          <Text weight="semibold" className="text-xs">
            {review ? 'Review' : 'Sync now'}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
}
