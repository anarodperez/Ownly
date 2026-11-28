import { Redirect, Tabs } from 'expo-router';
import { PlatformPressable } from 'expo-router/react-navigation';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';

const routes: { name: string; title: string; icon: IconName }[] = [
  { name: 'finanzas', title: 'Dinero', icon: 'creditCard' },
  { name: 'comidas', title: 'Comidas', icon: 'food' },
  { name: 'inicio', title: 'Inicio', icon: 'dashboard' },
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
    tabBarShowLabel: false,
    tabBarStyle: { height: 68 + insets.bottom, paddingTop: 0, paddingBottom: insets.bottom, backgroundColor: c.surface, borderTopColor: c.line, borderTopWidth: 1 },
    tabBarItemStyle: { padding: 0 },
  }}>
    {routes.map((route) => <Tabs.Screen key={route.name} name={route.name} options={{
      title: route.title,
      tabBarAccessibilityLabel: route.title,
      tabBarButton: ({ children: _children, style, ...props }) => {
        const selected = props['aria-selected'] === true;
        return <PlatformPressable {...props}
          style={[style, { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 0 }]}
          hoverEffect={{ color: 'transparent', hoverOpacity: 0, activeOpacity: 0 }}
          android_ripple={{ color: 'transparent', borderless: false }} pressOpacity={1}>
          <View pointerEvents="none" style={{ width: 52, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? c.primarySoft : 'transparent' }}>
            <Icon name={route.icon} size={28} color={selected ? c.primary : c.tab} />
          </View>
        </PlatformPressable>;
      },
    }} />)}
  </Tabs>;
}
