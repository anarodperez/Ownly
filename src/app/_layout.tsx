import { DialogProvider, useDialog } from '@/components/dialogs';
import { useEffect, useRef } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ActivityIndicator, View } from 'react-native';
import { BiometricLockScreen } from '@/components/biometric-lock-screen';
import { AuthScreen } from '@/components/auth-screen';
import { OwnlyProvider, useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';

function RootNavigator() {
  const showDialog = useDialog();
  const { themeMode, session, ready, authNotice, clearAuthNotice, biometricReady, biometricEnabled, biometricUnlocked, biometricPasswordFallback, showPasswordLoginWithBiometric, returnToBiometricLogin } = useOwnly();
  const router = useRouter();
  const authRouteInitialized = useRef(false);
  const previousUserId = useRef<string | null>(null);
  const c = useTheme(themeMode);

  useEffect(() => {
    if (!ready) return;
    const userId = session?.user.id ?? null;
    if (!authRouteInitialized.current) {
      authRouteInitialized.current = true;
      previousUserId.current = userId;
      return;
    }
    if (!previousUserId.current && userId) router.replace('/inicio');
    previousUserId.current = userId;
  }, [ready, router, session?.user.id]);

  useEffect(() => {
    if (!session || !authNotice) return;
    showDialog('Correo confirmado', authNotice);
    clearAuthNotice();
  }, [session, authNotice, clearAuthNotice, showDialog]);

  const locked = !!session && biometricEnabled && !biometricUnlocked;
  return <View style={{ flex: 1, backgroundColor: c.background }}>
    <StatusBar style={c.text === '#F2F0F8' ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background }, animation: 'fade' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="setup" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="recetas/[id]" options={{ animation: 'default' }} />
    </Stack>
    {!biometricReady ? <View style={{ position: 'absolute', inset: 0, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={c.primary} size="large" /></View> : null}
    {locked ? <View style={{ position: 'absolute', inset: 0, zIndex: 10 }}>{biometricPasswordFallback ? <AuthScreen biometricFallback onUseBiometric={returnToBiometricLogin} /> : <BiometricLockScreen onUsePassword={showPasswordLoginWithBiometric} />}</View> : null}
  </View>;
}

export default function RootLayout() {
  return <SafeAreaProvider><OwnlyProvider><DialogProvider><RootNavigator /></DialogProvider></OwnlyProvider></SafeAreaProvider>;
}
