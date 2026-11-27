import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const ENABLED_KEY = 'ownly.biometric-login';
const PENDING_SIGNUP_KEY = 'ownly.biometric-signup-pending';

export async function biometricAvailability() {
  const [hardware, enrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  return { available: hardware && enrolled, hardware, enrolled };
}

export function authenticateBiometric() {
  return LocalAuthentication.authenticateAsync({
    promptMessage: 'Desbloquea Ownly',
    promptSubtitle: 'Confirma tu identidad para acceder a tu cuenta',
    cancelLabel: 'Ahora no',
  });
}

export async function readBiometricLink() {
  const value = await SecureStore.getItemAsync(ENABLED_KEY);
  return { userId: value && value !== 'true' ? value : null, legacyEnabled: value === 'true' };
}

// Used during cold-start session cleanup, before Supabase has restored its
// session and exposed the account id to the provider.
export async function readBiometricEnabled() {
  const link = await readBiometricLink();
  return !!link.userId || link.legacyEnabled;
}

export async function writeBiometricEnabled(enabled: boolean, userId?: string) {
  if (enabled) {
    if (!userId) throw new Error('Inicia sesión antes de vincular la biometría con una cuenta.');
    await SecureStore.setItemAsync(ENABLED_KEY, userId);
  }
  else await SecureStore.deleteItemAsync(ENABLED_KEY);
}

export async function queueBiometricSignup(enabled: boolean) {
  if (enabled) await SecureStore.setItemAsync(PENDING_SIGNUP_KEY, 'true');
  else await SecureStore.deleteItemAsync(PENDING_SIGNUP_KEY);
}

export async function consumeBiometricSignup() {
  const pending = await SecureStore.getItemAsync(PENDING_SIGNUP_KEY);
  await SecureStore.deleteItemAsync(PENDING_SIGNUP_KEY);
  return pending === 'true';
}
