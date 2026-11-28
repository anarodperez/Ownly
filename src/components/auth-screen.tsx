import { useDialog } from '@/components/dialogs';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Field, PasswordField, Surface } from '@/components/primitives';
import { Icon } from '@/components/system-icon';
import { biometricAvailability, queueBiometricSignup } from '@/lib/biometrics';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';

export function AuthScreen({ biometricFallback = false, onUseBiometric }: { biometricFallback?: boolean; onUseBiometric?: () => void } = {}) {
  const showDialog = useDialog();
  const { signIn, signUp, themeMode, syncError } = useOwnly();
  const c = useTheme(themeMode);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [biometricOnSignup, setBiometricOnSignup] = useState(false);

  async function toggleBiometricSignup() {
    if (biometricOnSignup) {
      setBiometricOnSignup(false);
      return;
    }
    try {
      const { available, hardware, enrolled } = await biometricAvailability();
      if (!hardware) showDialog('Biometría no disponible', 'Este móvil no tiene lector de huella ni reconocimiento facial compatible.');
      else if (!enrolled) showDialog('Configura tu huella', 'Añade primero una huella o el reconocimiento facial en los ajustes del móvil.');
      else if (available) setBiometricOnSignup(true);
      else showDialog('No disponible', 'No se ha podido activar la autenticación biométrica.');
    } catch {
      showDialog('No se ha podido comprobar', 'Prueba de nuevo o activa la huella en los ajustes del móvil.');
    }
  }

  async function submit() {
    setBusy(true);
    setError('');
    try {
      if (mode === 'signin') await signIn(email, password);
      else {
        await queueBiometricSignup(biometricOnSignup);
        const confirmationRequired = await signUp(email, password);
        if (confirmationRequired) showDialog('Revisa tu correo', 'Abre el enlace en este mismo móvil para confirmar tu cuenta y entrar automáticamente en Ownly.');
      }
      setPassword('');
    } catch (cause) {
      if (mode === 'signup') await queueBiometricSignup(false).catch(() => undefined);
      setError(cause instanceof Error ? cause.message : 'No se pudo completar la solicitud.');
    } finally {
      setBusy(false);
    }
  }

  const dark = c.text === '#F2F0F8';
  const authBackground = dark ? '#211A31' : '#EDE8F6';
  return <SafeAreaView style={{ flex: 1, backgroundColor: authBackground }}>
    <View pointerEvents="none" style={{ position: 'absolute', top: -125, right: -105, width: 320, height: 320, borderRadius: 200, backgroundColor: dark ? '#7552AD' : '#C7B5E7', opacity: dark ? 0.25 : 0.4 }} />
    <View pointerEvents="none" style={{ position: 'absolute', bottom: -150, left: -135, width: 360, height: 360, borderRadius: 220, backgroundColor: dark ? '#405B8B' : '#C5D0EF', opacity: dark ? 0.23 : 0.44 }} />
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
      <View style={{ gap: 24 }}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 56, height: 56, borderRadius: 20, backgroundColor: dark ? '#44365F' : '#DDD2F0', alignItems: 'center', justifyContent: 'center' }}><Icon name="wallet" size={28} color={c.primary} /></View>
            <Text style={{ color: c.text, fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.7 }}>Ownly</Text>
          </View>
          <Text style={{ color: c.text, opacity: 0.76, fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 310 }}>Tu dinero y tu día, en orden.</Text>
        </View>
        <Surface style={{ gap: 16, padding: 20, backgroundColor: dark ? '#2C263B' : '#FFFFFF', borderWidth: 1, borderColor: dark ? 'rgba(238, 229, 255, 0.17)' : '#FFFFFF', elevation: dark ? 10 : 5, shadowColor: dark ? '#090612' : '#574575', shadowOpacity: dark ? 0.28 : 0.12, shadowRadius: 22, shadowOffset: { width: 0, height: 10 } }}>
          <View style={{ gap: 4 }}>
            <Text style={{ color: c.text, fontSize: 21, fontWeight: '700' }}>{mode === 'signin' ? 'Iniciar sesión' : 'Crea tu cuenta'}</Text>
          </View>
          <Field label="Correo electrónico" value={email} onChangeText={setEmail} placeholder="tu@correo.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
          <PasswordField label="Contraseña" value={password} onChangeText={setPassword} placeholder="Al menos 6 caracteres" autoCapitalize="none" autoComplete={mode === 'signin' ? 'password' : 'new-password'} textContentType={mode === 'signin' ? 'password' : 'newPassword'} />
          {mode === 'signup' ? <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: biometricOnSignup }} onPress={() => void toggleBiometricSignup()} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 11 }}>
            <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, borderColor: biometricOnSignup ? c.primary : c.muted, backgroundColor: biometricOnSignup ? c.primary : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{biometricOnSignup ? <Icon name="check" size={17} color={c.onPrimary} /> : null}</View>
            <View style={{ flex: 1, gap: 2 }}><Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>Activar acceso con huella o rostro</Text><Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>Usará la biometría ya configurada en este móvil.</Text></View>
            <Icon name="fingerprint" size={23} color={c.primary} />
          </Pressable> : null}
          {error || syncError ? <Text accessibilityRole="alert" style={{ color: c.red, fontSize: 13, lineHeight: 19 }}>{error || syncError}</Text> : null}
          <Button title={mode === 'signin' ? 'Iniciar sesión' : 'Crear cuenta'} icon="lock" loading={busy} disabled={!email.includes('@') || password.length < 6} onPress={() => void submit()} />
          {biometricFallback ? <Pressable accessibilityRole="button" onPress={onUseBiometric} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}><Icon name="fingerprint" size={19} color={c.primary} /><Text style={{ color: c.primary, fontWeight: '600', fontSize: 14 }}>Volver a usar biometría</Text></Pressable> : null}
          <Pressable accessibilityRole="button" onPress={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setBiometricOnSignup(false); setError(''); }} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.primary, fontWeight: '600', fontSize: 14 }}>{mode === 'signin' ? '¿Eres nuevo? Crea una cuenta' : 'Ya tengo cuenta'}</Text></Pressable>
        </Surface>
        <Text style={{ color: c.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' }}>{biometricFallback ? 'Puedes volver a iniciar con biometría cuando quieras.' : 'Al cerrar la app se te pedirá iniciar sesión de nuevo.'}</Text>
      </View>
    </ScrollView>
  </SafeAreaView>;
}
