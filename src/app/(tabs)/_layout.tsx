import { Redirect, Tabs } from 'expo-router';
import { PlatformPressable } from 'expo-router/react-navigation';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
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
  const [pressedRoute, setPressedRoute] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();
  if (!remoteReady) return <Redirect href="/setup" />;
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={c.primary} size="large" /></View>;
  if (!session) return <Redirect href="/sign-in" />;
  return <Tabs screenOptions={{
    headerShown: false,
    animation: 'none',
    tabBarShowLabel: false,
    tabBarActiveTintColor: c.primary,
    tabBarInactiveTintColor: c.tab,
    tabBarStyle: { height: 68 + insets.bottom, paddingTop: 0, paddingBottom: Math.max(8, insets.bottom), backgroundColor: c.surface, borderTopColor: c.line, borderTopWidth: 1 },
    tabBarItemStyle: { alignItems: 'center', justifyContent: 'center', paddingTop: 0, paddingBottom: 0 },
  }}>
    {routes.map((route) => <Tabs.Screen key={route.name} name={route.name} options={{ title: route.title, tabBarButton: (props) => <PlatformPressable {...props} style={[props.style, { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 0 }]} onPressIn={() => setPressedRoute(route.name)} onPressOut={() => setPressedRoute(null)} android_ripple={{ color: 'transparent', borderless: false, radius: 32 }} />, tabBarIcon: ({ color }) => <View style={{ width: 52, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 44, height: 36, borderRadius: 18, backgroundColor: c.pressOverlay, boxShadow: c.pressGlow, opacity: pressedRoute === route.name ? 1 : 0, transform: [{ scale: reducedMotion ? 1 : pressedRoute === route.name ? 1 : 0.88 }], transitionProperty: 'opacity, transform', transitionDuration: reducedMotion ? 0 : 180, transitionTimingFunction: 'ease-out' }} />
      <Icon name={route.icon} size={26} color={color as string} />
    </View> }} />)}
  </Tabs>;
}
