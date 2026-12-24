import { Tabs } from 'expo-router/js-tabs';
import { NavBar, type NavTab } from '@/components/NavBar';
import { useLocalSettings } from '@/hooks/useLocalData';

export default function TabsLayout() {
  const settings = useLocalSettings();
  const showPlan = settings.data?.features?.calendar !== false;
  const tabs: NavTab[] = [
    { name: 'index', label: 'Home', icon: 'house' },
    { name: 'activity', label: 'Transactions', icon: 'receipt' },
    ...(showPlan ? [{ name: 'plan', label: 'Calendar', icon: 'calendar' } as const] : []),
    { name: 'more', label: 'More', icon: 'menu' },
  ];
  return (
    <Tabs
      tabBar={(props) => <NavBar {...props} tabs={tabs} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="activity" />
      <Tabs.Screen name="plan" options={{ href: showPlan ? undefined : null }} />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
