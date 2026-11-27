import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import Animated, { LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { AppSectionHeader, Button, Field, PasswordField, Screen, SectionTitle, Surface } from '@/components/primitives';
import { Icon, type IconName } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme, type ThemeMode } from '@/theme';

const themes: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Noche', icon: 'moon' },
  { value: 'system', label: 'Sistema', icon: 'device' },
];
const accordionLayout = LinearTransition.duration(220).reduceMotion(ReduceMotion.System);

export default function SettingsScreen() {
  const { session, ready, remoteReady, themeMode, setThemeMode, signOut, updateDisplayName, changePassword, biometricEnabled, enableBiometric, disableBiometric } = useOwnly();
  const router = useRouter();
  const c = useTheme(themeMode);
  const [signingOut, setSigningOut] = useState(false);
  const [displayName, setDisplayName] = useState(String(session?.user.user_metadata?.display_name ?? ''));
  const [savingName, setSavingName] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordAgain, setPasswordAgain] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingBiometric, setSavingBiometric] = useState(false);
  const [accountOpen, setAccountOpen] = useState(true);
  const [securityOpen, setSecurityOpen] = useState(false);

  useEffect(() => { setDisplayName(String(session?.user.user_metadata?.display_name ?? '')); }, [session?.user.id, session?.user.user_metadata?.display_name]);

  async function saveName() {
    setSavingName(true);
    try {
      await updateDisplayName(displayName);
      Alert.alert('Nombre actualizado', 'Tu nombre ya aparece en Ownly.');
    } catch (error) {
      Alert.alert('No se ha guardado', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
    } finally { setSavingName(false); }
  }

  async function savePassword() {
    if (password.length < 8) { Alert.alert('Contraseña demasiado corta', 'Usa al menos 8 caracteres.'); return; }
    if (password !== passwordAgain) { Alert.alert('Las contraseñas no coinciden', 'Revisa ambos campos y vuelve a intentarlo.'); return; }
    setSavingPassword(true);
    try {
      await changePassword(password);
      setPassword('');
      setPasswordAgain('');
      Alert.alert('Contraseña actualizada', 'La próxima vez que uses el formulario, inicia sesión con la contraseña nueva.');
    } catch (error) {
      Alert.alert('No se ha cambiado la contraseña', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
    } finally { setSavingPassword(false); }
  }

  async function toggleBiometric() {
    setSavingBiometric(true);
    try {
      if (biometricEnabled) {
        await disableBiometric();
        Alert.alert('Acceso biométrico desactivado', 'Al cerrar la app tendrás que iniciar sesión con correo y contraseña.');
      } else if (await enableBiometric()) {
        Alert.alert('Acceso biométrico activado', 'Podrás abrir Ownly con la huella o el reconocimiento facial de este móvil.');
      }
    } catch (error) {
      Alert.alert('No se ha podido cambiar', error instanceof Error ? error.message : 'Inténtalo de nuevo.');
    } finally { setSavingBiometric(false); }
  }

  function confirmSignOut() {
    const detail = biometricEnabled
      ? 'La sesión quedará bloqueada. Para volver a entrar, usa la huella o cancela y escribe tu correo y contraseña.'
      : 'Al cerrar la app tendrás que volver a iniciar sesión con tu correo y contraseña.';
    Alert.alert('Cerrar sesión', detail, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: () => {
        setSigningOut(true);
        void signOut().catch((error) => Alert.alert('No se pudo cerrar sesión', error instanceof Error ? error.message : 'Inténtalo de nuevo.')).finally(() => setSigningOut(false));
      } },
    ]);
  }

  if (!remoteReady) return <Redirect href="/setup" />;
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={c.primary} size="large" /></View>;
  if (!session) return <Redirect href="/sign-in" />;

  return <Screen header={<AppSectionHeader title="Ajustes" icon="settings" subtitle="Tu cuenta y tus preferencias." onBack={() => router.back()} showSettings={false} />}>

    <Surface style={{ padding: 0, overflow: 'hidden' }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: accountOpen }} onPress={() => setAccountOpen((open) => !open)} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 17 }}>
        <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="account" color={c.blue} size={20} /></View>
        <Text style={{ flex: 1, color: c.text, fontSize: 16, fontWeight: '700' }}>Mi cuenta</Text>
        <Icon name={accountOpen ? 'chevronDown' : 'chevronRight'} color={c.muted} size={21} />
      </Pressable>
      {accountOpen ? <Animated.View layout={accordionLayout} style={{ paddingHorizontal: 17, paddingBottom: 18, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="account" color={c.blue} size={23} /></View>
          <View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.text, fontWeight: '600', fontSize: 15 }}>{displayName || session?.user.email}</Text><Text style={{ color: c.muted, fontSize: 13 }}>{session?.user.email}</Text></View>
        </View>
        <Field label="Nombre visible" value={displayName} onChangeText={setDisplayName} placeholder="Cómo quieres que te llamemos" autoCapitalize="words" autoComplete="name" />
        <Button title="Guardar nombre" icon="check" kind="secondary" loading={savingName} disabled={!displayName.trim()} onPress={() => void saveName()} />
      </Animated.View> : null}
    </Surface>

    <Surface style={{ padding: 0, overflow: 'hidden' }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: securityOpen }} onPress={() => setSecurityOpen((open) => !open)} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 17 }}>
        <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="lock" color={c.primary} size={19} /></View>
        <Text style={{ flex: 1, color: c.text, fontSize: 16, fontWeight: '700' }}>Seguridad</Text>
        <Icon name={securityOpen ? 'chevronDown' : 'chevronRight'} color={c.muted} size={21} />
      </Pressable>
      {securityOpen ? <Animated.View layout={accordionLayout} style={{ paddingHorizontal: 17, paddingBottom: 18, gap: 15 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 42, height: 42, borderRadius: 15, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="fingerprint" color={c.primary} size={22} /></View>
          <View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>Huella o reconocimiento facial</Text><Text style={{ color: c.muted, fontSize: 13, lineHeight: 18 }}>{biometricEnabled ? 'Activado en este móvil.' : 'Usa la biometría configurada en tu móvil.'}</Text></View>
        </View>
        <Button title={biometricEnabled ? 'Desactivar biometría' : 'Activar biometría'} icon="fingerprint" kind="secondary" loading={savingBiometric} onPress={() => void toggleBiometric()} />
        <View style={{ height: 1, backgroundColor: c.line }} />
        <View style={{ gap: 4 }}><Text style={{ color: c.text, fontWeight: '600', fontSize: 15 }}>Contraseña</Text><Text style={{ color: c.muted, fontSize: 13 }}>Cámbiala cuando quieras.</Text></View>
        <PasswordField label="Nueva contraseña" value={password} onChangeText={setPassword} placeholder="Mínimo 8 caracteres" autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <PasswordField label="Repite la contraseña" value={passwordAgain} onChangeText={setPasswordAgain} placeholder="Vuelve a escribirla" autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <Button title="Actualizar contraseña" icon="lock" kind="secondary" loading={savingPassword} disabled={!password || !passwordAgain} onPress={() => void savePassword()} />
      </Animated.View> : null}
    </Surface>

    <View style={{ gap: 12 }}>
      <SectionTitle title="Apariencia" />
      <Surface style={{ gap: 13 }}>
        <Text style={{ color: c.muted, fontSize: 13 }}>Elige cómo quieres ver Ownly.</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {themes.map((option) => {
            const selected = themeMode === option.value;
            return <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setThemeMode(option.value)} style={{ flex: 1, minHeight: 78, borderRadius: 16, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: selected ? c.primarySoft : c.surfaceAlt, borderWidth: 1, borderColor: selected ? c.primary : 'transparent' }}>
              <Icon name={option.icon} color={selected ? c.primary : c.muted} size={21} />
              <Text style={{ color: selected ? c.primary : c.muted, fontSize: 12, fontWeight: selected ? '700' : '500' }}>{option.label}</Text>
            </Pressable>;
          })}
        </View>
      </Surface>
    </View>

    <View style={{ gap: 12 }}>
      <SectionTitle title="Sesión" />
      <Surface style={{ gap: 10 }}>
        <Text style={{ color: c.muted, fontSize: 13, lineHeight: 19 }}>Tus datos seguirán guardados. Se cerrará el acceso en este móvil.</Text>
        <Button title="Cerrar sesión" icon="logout" kind="destructive" loading={signingOut} onPress={confirmSignOut} />
      </Surface>
    </View>
  </Screen>;
}
