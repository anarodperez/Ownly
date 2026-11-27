import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';

const routes: { name: string; title: string; icon: IconName }[] = [
  { name: 'inicio', title: 'Inicio', icon: 'home' },
  { name: 'finanzas', title: 'Dinero', icon: 'wallet' },
  { name: 'comidas', title: 'Comidas', icon: 'food' },
  { name: 'listas', title: 'Listas', icon: 'tasks' },
  { name: 'casa', title: 'Casa', icon: 'house' },
];

export default function TabLayout() {
  const { themeMode, remoteReady, ready, session } = useOwnly();
  const c = useTheme(themeMode);
  const insets = useSafeAreaInsets();
  if (!remoteReady) return <Redirect href="/setup" />;
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={c.primary} size="large" /></View>;
  if (!session) return <Redirect href="/sign-in" />;
  return <Tabs screenOptions={{
    headerShown: false,
    animation: 'none',
    tabBarActiveTintColor: c.primary,
    tabBarInactiveTintColor: c.tab,
    tabBarStyle: { height: 68 + insets.bottom, paddingTop: 7, paddingBottom: Math.max(8, insets.bottom), backgroundColor: c.surface, borderTopColor: c.line, borderTopWidth: 1 },
    tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
  }}>
    {routes.map((route) => <Tabs.Screen key={route.name} name={route.name} options={{ title: route.title, tabBarIcon: ({ color }) => <Icon name={route.icon} size={22} color={color as string} /> }} />)}
  </Tabs>;
}
