import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session, User } from '@supabase/supabase-js';

import { isCloudConfigured, supabase } from '@/lib/supabase';
import { STORAGE_KEYS } from '@/services/keys';

WebBrowser.maybeCompleteAuthSession();

export type AuthProviderId = 'google' | 'azure';
export type AuthStatus = 'loading' | 'anonymous' | 'authenticated';

export interface Profile {
  id: string;
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  /** True while the user is on the on-device profile with no cloud account. */
  isLocal: boolean;
  provider: AuthProviderId | null;
  createdAt: string;
}

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  /** Whether the build has Supabase credentials at all. */
  cloudConfigured: boolean;
  /** Whether results are currently syncing to an account. */
  cloudActive: boolean;
  signingIn: AuthProviderId | null;
  error: string | null;
  signIn: (provider: AuthProviderId) => Promise<void>;
  signOut: () => Promise<void>;
  renameLocalProfile: (name: string) => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PROVIDER_LABELS: Record<AuthProviderId, string> = {
  google: 'Google',
  azure: 'Microsoft',
};

function randomId(): string {
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function loadLocalProfile(): Promise<Profile> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.localProfile);
    if (raw) return JSON.parse(raw) as Profile;
  } catch {
    // Corrupt profile — fall through and mint a fresh one.
  }
  const fresh: Profile = {
    id: randomId(),
    displayName: 'Navegador',
    email: null,
    avatarUrl: null,
    isLocal: true,
    provider: null,
    createdAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(STORAGE_KEYS.localProfile, JSON.stringify(fresh)).catch(() => {});
  return fresh;
}

/** Maps a Supabase user onto the app's profile shape. */
function profileFromUser(user: User): Profile {
  const meta = user.user_metadata ?? {};
  const provider = (user.app_metadata?.provider as AuthProviderId | undefined) ?? null;
  return {
    id: user.id,
    displayName:
      (meta.full_name as string) ||
      (meta.name as string) ||
      user.email?.split('@')[0] ||
      'Navegador',
    email: user.email ?? null,
    avatarUrl: (meta.avatar_url as string) || (meta.picture as string) || null,
    isLocal: false,
    provider: provider === 'google' || provider === 'azure' ? provider : null,
    createdAt: user.created_at ?? new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [localProfile, setLocalProfile] = useState<Profile | null>(null);
  const [signingIn, setSigningIn] = useState<AuthProviderId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const migratedFor = useRef<string | null>(null);

  // Bootstrap: always load the local profile so there is a usable identity
  // even when the cloud is unconfigured or the session restore fails.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const local = await loadLocalProfile();
      if (cancelled) return;
      setLocalProfile(local);

      if (!supabase) {
        setStatus('anonymous');
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      setSession(data.session ?? null);
      setStatus(data.session ? 'authenticated' : 'anonymous');
    })().catch(() => {
      if (!cancelled) setStatus('anonymous');
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Track sign-in / sign-out / token refresh.
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setStatus(nextSession ? 'authenticated' : 'anonymous');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const user = session?.user ?? null;

  const profile = useMemo<Profile | null>(
    () => (user ? profileFromUser(user) : localProfile),
    [user, localProfile],
  );

  // On the first authenticated render, hand local history over to the account.
  useEffect(() => {
    if (!user || !supabase) return;
    if (migratedFor.current === user.id) return;
    migratedFor.current = user.id;

    // Imported lazily so the sync layer (which pulls in the storage services)
    // never participates in this module's import cycle.
    import('@/services/sync')
      .then((mod) => mod.syncOnSignIn(user.id, profileFromUser(user)))
      .catch(() => {
        // Sync failures are non-fatal: local data is still intact and the
        // next app launch retries.
      });
  }, [user]);

  const signIn = useCallback(async (provider: AuthProviderId) => {
    if (!supabase) {
      setError(
        'A sincronização na nuvem ainda não está configurada nesta instalação. Os teus resultados continuam guardados neste dispositivo.',
      );
      return;
    }

    setSigningIn(provider);
    setError(null);

    try {
      if (Platform.OS === 'web') {
        // The browser navigates away; `detectSessionInUrl` finishes the job
        // when it comes back.
        const { error: oauthError } = await supabase.auth.signInWithOAuth({
          provider,
          options: { redirectTo: window.location.href.split('?')[0] },
        });
        if (oauthError) throw oauthError;
        return;
      }

      const redirectTo = AuthSession.makeRedirectUri({ scheme: 'nautaexam', path: 'auth/callback' });
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (oauthError) throw oauthError;
      if (!data?.url) throw new Error('O fornecedor não devolveu um endereço de autenticação.');

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== 'success') {
        // User dismissed the sheet — not an error worth showing.
        return;
      }

      const code = new URL(result.url).searchParams.get('code');
      if (!code) throw new Error('A resposta de autenticação não incluiu um código.');

      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) throw exchangeError;
    } catch (err) {
      const label = PROVIDER_LABELS[provider];
      setError(
        err instanceof Error
          ? `Não foi possível entrar com ${label}: ${err.message}`
          : `Não foi possível entrar com ${label}.`,
      );
    } finally {
      setSigningIn(null);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    migratedFor.current = null;
    await supabase.auth.signOut().catch(() => {});
    setSession(null);
    setStatus('anonymous');
  }, []);

  const renameLocalProfile = useCallback(async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setLocalProfile((current) => {
      if (!current) return current;
      const next = { ...current, displayName: trimmed };
      AsyncStorage.setItem(STORAGE_KEYS.localProfile, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      session,
      profile,
      cloudConfigured: isCloudConfigured,
      cloudActive: Boolean(user && isCloudConfigured),
      signingIn,
      error,
      signIn,
      signOut,
      renameLocalProfile,
      clearError,
    }),
    [status, user, session, profile, signingIn, error, signIn, signOut, renameLocalProfile, clearError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

export { PROVIDER_LABELS };
