import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';

export default function RouteGate() {
  const { themeMode, remoteReady, ready, session } = useOwnly();
  const c = useTheme(themeMode);
  if (!remoteReady) return <Redirect href="/setup" />;
  if (ready) return <Redirect href={session ? '/inicio' : '/sign-in'} />;
  return <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={c.primary} size="large" /></View>;
}
