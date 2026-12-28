import type { AppFeature } from '@mm/types';
import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import type { IconName } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { ListRow, SectionTitle, Text } from '@/components/ui';
import { useLocalSettings } from '@/hooks/useLocalData';
import { colors } from '@/lib/theme';

const SECTIONS: {
  title: string;
  items: { href: Href; title: string; subtitle: string; icon: IconName; feature?: AppFeature }[];
}[] = [
  {
    title: 'Look ahead',
    items: [
      {
        feature: 'calendar',
        href: '/plan',
        title: 'Calendar',
        subtitle: 'Planned bills and income',
        icon: 'calendar',
      },
      {
        feature: 'forecast',
        href: '/forecast',
        title: 'Forecast',
        subtitle: 'Projected balance',
        icon: 'chart-line',
      },
      {
        feature: 'afford',
        href: '/afford',
        title: 'Can I afford this?',
        subtitle: 'Check a purchase first',
        icon: 'shield-check',
      },
    ],
  },
  {
    title: 'Money',
    items: [
      {
        feature: 'budgets',
        href: '/budgets',
        title: 'Budgets',
        subtitle: 'Monthly limits',
        icon: 'chart-pie',
      },
      {
        feature: 'goals',
        href: '/goals',
        title: 'Goals',
        subtitle: 'Savings targets',
        icon: 'flag',
      },
      {
        feature: 'insights',
        href: '/insights',
        title: 'Insights',
        subtitle: 'Health and spending warnings',
        icon: 'triangle-alert',
      },
    ],
  },
  {
    title: 'App',
    items: [
      {
        href: '/categories',
        title: 'Categories',
        subtitle: 'Names and icons',
        icon: 'tag',
      },
      {
        href: '/settings',
        title: 'Settings',
        subtitle: 'Security, notifications, sync',
        icon: 'settings',
      },
    ],
  },
];

export default function MenuScreen() {
  const settings = useLocalSettings();
  const features = settings.data?.features;
  const sections = SECTIONS.map((s) => ({
    ...s,
    items: s.items.filter((item) => !item.feature || features?.[item.feature] !== false),
  })).filter((s) => s.items.length > 0);

  return (
    <Screen title="Menu" close contentClassName="gap-5">
      {sections.map((s) => (
        <View key={s.title} className="gap-1">
          <SectionTitle>{s.title}</SectionTitle>
          <View>
            {s.items.map((item) => (
              <ListRow
                key={item.title}
                icon={item.icon}
                title={item.title}
                subtitle={item.subtitle}
                onPress={() => router.push(item.href)}
              />
            ))}
          </View>
        </View>
      ))}
      <View className="mt-auto items-center gap-2.5 pt-4">
        <View className="h-14 w-14 items-center justify-center rounded-input bg-ink">
          <Logo kind="mark" height={20} color={colors.card} periodColor={colors.accent} />
        </View>
        <Text className="text-xs text-muted">Know your money before you spend it.</Text>
      </View>
    </Screen>
  );
}
