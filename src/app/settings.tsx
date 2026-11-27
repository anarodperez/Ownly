import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import Animated, { LinearTransition, ReduceMotion } from 'react-native-reanimated';
import Storage from 'expo-sqlite/kv-store';
import { AppSectionHeader, Button, Field, PasswordField, Screen, Surface } from '@/components/primitives';
import { Icon, type IconName } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme, type ThemeMode } from '@/theme';

const themes: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Noche', icon: 'moon' },
  { value: 'system', label: 'Sistema', icon: 'device' },
];
const accordionLayout = LinearTransition.duration(220).reduceMotion(ReduceMotion.System);
const accordionStorageKey = 'ownly.settings.accordions.v1';
const defaultOpenSections = { account: true, security: false };
type AccordionKey = keyof typeof defaultOpenSections;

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
  const [openSections, setOpenSections] = useState(defaultOpenSections);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const preferencesTouched = useRef(false);

  useEffect(() => { setDisplayName(String(session?.user.user_metadata?.display_name ?? '')); }, [session?.user.id, session?.user.user_metadata?.display_name]);

  useEffect(() => {
    let active = true;
    void Storage.getItem(accordionStorageKey).then((stored) => {
      if (!active || !stored || preferencesTouched.current) return;
      try {
        const saved = JSON.parse(stored) as Partial<Record<AccordionKey, unknown>>;
        setOpenSections({
          account: typeof saved.account === 'boolean' ? saved.account : defaultOpenSections.account,
          security: typeof saved.security === 'boolean' ? saved.security : defaultOpenSections.security,
        });
      } catch { /* Keep the defaults if saved preferences are invalid. */ }
    }).catch(() => undefined).finally(() => { if (active) setPreferencesLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    void Storage.setItem(accordionStorageKey, JSON.stringify(openSections)).catch(() => undefined);
  }, [openSections, preferencesLoaded]);

  function toggleSection(section: AccordionKey) {
    preferencesTouched.current = true;
    setOpenSections((current) => ({ ...current, [section]: !current[section] }));
  }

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
    <Surface style={{ padding: 8, gap: 3 }}>
      <SettingsAccordion icon="account" title="Mi cuenta" detail={session.user.email ?? 'Perfil y nombre visible'} isOpen={openSections.account} onToggle={() => toggleSection('account')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="account" color={c.blue} size={23} /></View>
          <View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.text, fontWeight: '600', fontSize: 15 }}>{displayName || session.user.email}</Text><Text style={{ color: c.muted, fontSize: 13 }}>{session.user.email}</Text></View>
        </View>
        <Field label="Nombre visible" value={displayName} onChangeText={setDisplayName} placeholder="Cómo quieres que te llamemos" autoCapitalize="words" autoComplete="name" />
        <Button title="Guardar nombre" icon="check" kind="secondary" loading={savingName} disabled={!displayName.trim()} onPress={() => void saveName()} />
      </SettingsAccordion>
      <View style={{ height: 1, marginHorizontal: 14, backgroundColor: c.line }} />
      <SettingsAccordion icon="lock" title="Seguridad" detail="Biometría y contraseña" isOpen={openSections.security} onToggle={() => toggleSection('security')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 42, height: 42, borderRadius: 15, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="fingerprint" color={c.primary} size={22} /></View>
          <View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>Huella o reconocimiento facial</Text><Text style={{ color: c.muted, fontSize: 13, lineHeight: 18 }}>{biometricEnabled ? 'Activado en este móvil.' : 'Usa la biometría configurada en tu móvil.'}</Text></View>
        </View>
        <Button title={biometricEnabled ? 'Desactivar biometría' : 'Activar biometría'} icon="fingerprint" kind="secondary" loading={savingBiometric} onPress={() => void toggleBiometric()} />
        <View style={{ height: 1, backgroundColor: c.line }} />
        <View style={{ gap: 4 }}><Text style={{ color: c.text, fontWeight: '600', fontSize: 15 }}>Contraseña</Text><Text style={{ color: c.muted, fontSize: 13 }}>Cámbiala cuando quieras.</Text></View>
        <PasswordField label="Nueva contraseña" value={password} onChangeText={setPassword} placeholder="Mínimo 8 caracteres" autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <PasswordField label="Repite la contraseña" value={passwordAgain} onChangeText={setPasswordAgain} placeholder="Vuelve a escribirla" autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <Button title="Actualizar contraseña" icon="check" kind="secondary" loading={savingPassword} disabled={!password || !passwordAgain} onPress={() => void savePassword()} />
      </SettingsAccordion>
    </Surface>

    <Surface style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: c.blueSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="sun" color={c.blue} size={22} /></View>
        <View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>Apariencia</Text><Text style={{ color: c.muted, fontSize: 13 }}>Elige el tema de Ownly.</Text></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 9 }}>
        {themes.map((option) => {
          const selected = themeMode === option.value;
          const previewBackground = option.value === 'dark' ? '#171221' : '#F3F0F9';
          const previewHeader = option.value === 'dark' ? '#493967' : '#51378F';
          const previewAccent = option.value === 'dark' ? '#AD91EF' : '#6849AA';
          return <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setThemeMode(option.value)} style={({ pressed }) => [{ flex: 1, minHeight: 88, borderRadius: 17, padding: 11, justifyContent: 'space-between', gap: 10, backgroundColor: selected ? c.primarySoft : c.surfaceAlt, borderWidth: 1.5, borderColor: selected ? c.primary : c.line }, pressed ? { opacity: 0.84 } : null]}>
            <View style={{ height: 24, flexDirection: 'row', gap: 4, overflow: 'hidden', borderRadius: 7 }}>
              <View style={{ flex: 1, backgroundColor: previewBackground }} />
              <View style={{ width: 13, backgroundColor: previewHeader }} />
              <View style={{ width: 13, backgroundColor: previewAccent }} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name={option.icon} color={selected ? c.primary : c.muted} size={16} /><Text style={{ color: selected ? c.primary : c.text, fontSize: 12, fontWeight: selected ? '700' : '600' }}>{option.label}</Text></View>
              {selected ? <Icon name="check" color={c.primary} size={16} /> : null}
            </View>
          </Pressable>;
        })}
      </View>
    </Surface>

    <Surface style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: c.redSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="logout" color={c.red} size={21} /></View>
        <View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>Sesión</Text><Text style={{ color: c.muted, fontSize: 13, lineHeight: 18 }}>Tus datos seguirán guardados en tu cuenta.</Text></View>
      </View>
      <Button title="Cerrar sesión" icon="logout" kind="destructive" loading={signingOut} onPress={confirmSignOut} />
    </Surface>
  </Screen>;
}

function SettingsAccordion({ icon, title, detail, isOpen, onToggle, children }: { icon: IconName; title: string; detail: string; isOpen: boolean; onToggle: () => void; children: ReactNode }) {
  const c = useTheme(useOwnly().themeMode);
  return <View>
    <Pressable accessibilityRole="button" accessibilityLabel={title + ', ' + (isOpen ? 'contraer' : 'expandir')} accessibilityState={{ expanded: isOpen }} onPress={onToggle} style={({ pressed }) => [{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 15, borderCurve: 'continuous', backgroundColor: isOpen ? c.primarySoft : 'transparent' }, pressed ? { opacity: 0.84 } : null]}>
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={c.primary} size={21} /></View>
      <View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{title}</Text><Text numberOfLines={1} style={{ color: c.muted, fontSize: 12 }}>{detail}</Text></View>
      <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} color={c.primary} size={21} />
    </Pressable>
    {isOpen ? <Animated.View layout={accordionLayout} style={{ paddingHorizontal: 13, paddingTop: 16, paddingBottom: 18, gap: 16 }}>
      {children}
    </Animated.View> : null}
  </View>;
}
