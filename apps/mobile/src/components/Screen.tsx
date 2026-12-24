import { type ReactNode } from 'react';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavBarSpace } from '@/hooks/useNavBarSpace';
import { colors } from '@/lib/theme';
import { DemoBanner } from './DemoBanner';
import { SyncNotice } from './SyncNotice';
import { IconButton, Text } from './ui';

/**
 * Same header on every screen: title on the left, at most one round button on the right.
 */
export function ScreenHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between px-4 pb-2 pt-3">
      <Text
        weight="semibold"
        accessibilityRole="header"
        className="flex-1 text-2xl"
        numberOfLines={1}
      >
        {title}
      </Text>
      <View className="-mr-0.5 h-11 justify-center">{right}</View>
    </View>
  );
}

export interface ScreenProps {
  children: ReactNode;
  title: string;
  /** Round button of a main screen. Leave out on screens with `close`. */
  right?: ReactNode;
  /** Opened over another screen: the button closes it. */
  close?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentClassName?: string;
}

export function Screen({
  children,
  title,
  right,
  close,
  refreshing,
  onRefresh,
  contentClassName,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const navBarSpace = useNavBarSpace();
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-canvas">
      <DemoBanner />
      <ScreenHeader
        title={title}
        right={close ? <IconButton icon="x" label="Close" onPress={() => router.back()} /> : right}
      />
      {close ? null : <SyncNotice />}
      <ScrollView
        className="flex-1"
        contentContainerClassName={`gap-4 px-4 ${contentClassName ?? ''}`}
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: close ? insets.bottom + 28 : navBarSpace,
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={!!refreshing}
              onRefresh={onRefresh}
              tintColor={colors.ink}
              colors={[colors.ink]}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
