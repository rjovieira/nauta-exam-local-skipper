import 'react-native-url-polyfill/auto';

import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Cloud sync is entirely optional. When the two public env vars are absent the
 * client is `null` and every service falls back to on-device storage, so the
 * app is fully usable before a Supabase project exists.
 */
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const isCloudConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isCloudConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        storage: AsyncStorage,
        // PKCE works for both the native browser redirect and the web
        // callback, so the two platforms share one flow.
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        // Only the web build ever lands back on a URL carrying the auth code.
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;

// On native the JS timer that refreshes tokens keeps firing in the background
// and fails; Supabase's guidance is to gate it on foreground state.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

/** Throws a readable error instead of a null-deref when cloud calls are attempted. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase não está configurado. Define EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.',
    );
  }
  return supabase;
}
