import { Tabs } from 'expo-router/js-tabs';
import { NavBar, type NavTab } from '@/components/NavBar';

const TABS: readonly NavTab[] = [
  { name: 'index', label: 'Home', icon: 'house' },
  { name: 'activity', label: 'Transactions', icon: 'receipt' },
];

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <NavBar {...props} tabs={TABS} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="activity" />
    </Tabs>
  );
}
