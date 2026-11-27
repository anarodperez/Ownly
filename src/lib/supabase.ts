import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import { markAppBackgrounded, markAppResumed, secureSessionStorage } from './secure-session-storage';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabaseReady = Boolean(url && key && !url.includes('your-project'));

export const supabase = supabaseReady
  ? createClient(url!, key!, {
      auth: {
        storage: secureSessionStorage,
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

if (supabase && Platform.OS !== 'web') {
  let enteredBackgroundInThisRuntime = false;
  AppState.addEventListener('change', (state) => {
    if (state !== 'active') {
      enteredBackgroundInThisRuntime = true;
      void markAppBackgrounded().catch(() => undefined);
      supabase.auth.stopAutoRefresh();
    } else {
      if (enteredBackgroundInThisRuntime) {
        enteredBackgroundInThisRuntime = false;
        void markAppResumed().catch(() => undefined);
      }
      void supabase.auth.startAutoRefresh();
    }
  });
}
