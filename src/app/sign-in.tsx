import { AuthScreen } from '@/components/auth-screen';
import { Redirect } from 'expo-router';
import { useOwnly } from '@/providers/ownly-provider';

export default function SignInRoute() {
  const { remoteReady, ready, session } = useOwnly();
  if (!remoteReady) return <Redirect href="/setup" />;
  if (ready && session) return <Redirect href="/inicio" />;
  return <AuthScreen />;
}
