import { SupabaseSetupScreen } from '@/components/supabase-setup';
import { Redirect } from 'expo-router';
import { useOwnly } from '@/providers/ownly-provider';

export default function SupabaseSetupRoute() {
  if (useOwnly().remoteReady) return <Redirect href="/" />;
  return <SupabaseSetupScreen />;
}
