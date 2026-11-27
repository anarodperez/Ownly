import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/primitives';
import { Icon } from '@/components/system-icon';
import { useOwnly } from '@/providers/ownly-provider';
import { useTheme } from '@/theme';

export function BiometricLockScreen({ onUsePassword }: { onUsePassword: () => void }) {
  const { themeMode, unlockWithBiometric } = useOwnly();
  const c = useTheme(themeMode);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const attempted = useRef(false);

  const unlock = useCallback(async () => {
    setBusy(true);
    setMessage('');
    try {
      const result = await unlockWithBiometric();
      if (result === 'failed') setMessage('No se ha podido verificar. Inténtalo otra vez.');
    } catch {
      setMessage('La biometría no está disponible ahora. Puedes volver a intentarlo.');
    } finally {
      setBusy(false);
    }
  }, [unlockWithBiometric]);

  useEffect(() => {
    const attempt = () => {
      if (attempted.current) return;
      attempted.current = true;
      void unlock();
    };
    if (AppState.currentState === 'active') attempt();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') attempted.current = false;
      else attempt();
    });
    return () => subscription.remove();
  }, [unlock]);

  return <SafeAreaView style={{ flex: 1, backgroundColor: c.background, justifyContent: 'center', padding: 28 }}>
    <View style={{ alignItems: 'center', gap: 18 }}>
      <View style={{ width: 76, height: 76, borderRadius: 26, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="fingerprint" size={38} color={c.primary} /></View>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={{ color: c.text, fontSize: 28, fontWeight: '700' }}>Desbloquea Ownly</Text>
        <Text style={{ color: c.muted, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>Confirma tu identidad con la huella o el reconocimiento facial de este móvil.</Text>
      </View>
      {message ? <Text accessibilityRole="alert" style={{ color: c.red, fontSize: 13, textAlign: 'center' }}>{message}</Text> : null}
      <View style={{ width: '100%', gap: 8, marginTop: 6 }}>
        <Button title="Desbloquear con biometría" icon="fingerprint" loading={busy} onPress={() => void unlock()} />
        <Button title="Cancelar y usar correo y contraseña" icon="back" kind="quiet" onPress={onUsePassword} />
      </View>
    </View>
  </SafeAreaView>;
}
