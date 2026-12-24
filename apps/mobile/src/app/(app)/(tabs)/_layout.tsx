import { Tabs } from 'expo-router/js-tabs';
import { NavBar, type NavTab } from '@/components/NavBar';
import { ToastHost } from '@/components/ToastHost';
import { useLocalSettings } from '@/hooks/useLocalData';

export default function TabsLayout() {
  const settings = useLocalSettings();
  const showAccounts = settings.data?.features?.accounts !== false;
  const tabs: NavTab[] = [
    { name: 'index', label: 'Home', icon: 'house' },
    { name: 'activity', label: 'Transactions', icon: 'receipt' },
    { name: 'spending', label: 'Spending', icon: 'chart-pie' },
    ...(showAccounts ? [{ name: 'accounts', label: 'Accounts', icon: 'wallet' } as const] : []),
  ];
  return (
    <Tabs
      tabBar={(props) => (
        <>
          <ToastHost />
          <NavBar {...props} tabs={tabs} />
        </>
      )}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="activity" />
      <Tabs.Screen name="spending" />
      <Tabs.Screen name="accounts" options={{ href: showAccounts ? undefined : null }} />
    </Tabs>
  );
}
