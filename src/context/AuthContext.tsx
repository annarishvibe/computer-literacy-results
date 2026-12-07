import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { EmailOtpType, Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { fetchProfile } from '../lib/data';
import { getSavedPasskey, registerPasskey, removeSavedPasskey, syncStoredPasskeyToken } from '../lib/passkeys';
import type { Profile } from '../lib/types';

interface AuthContextValue {
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  emailConfirmed: boolean;
  recoveryMode: boolean;
  passkeyEnabled: boolean;
  passkeySupported: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  resendConfirmation: (email: string) => Promise<void>;
  confirmEmailLink: (tokenHash: string, type: EmailOtpType) => Promise<void>;
  enablePasskey: () => Promise<void>;
  disablePasskey: () => void;
  clearRecoveryMode: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function translateAuthError(message: string, code?: string): string {
  const text = message.toLowerCase();
  if (code === 'invalid_credentials' || text.includes('invalid login credentials')) {
    return 'Неверный email или пароль.';
  }
  if (text.includes('email not confirmed')) {
    return 'Электронная почта ещё не подтверждена. Проверьте письмо со ссылкой.';
  }
  if (text.includes('user already registered') || text.includes('already been registered')) {
    return 'Пользователь с такой почтой уже зарегистрирован. Войдите в аккаунт.';
  }
  if (text.includes('password should be at least')) {
    return 'Пароль должен содержать минимум 6 символов.';
  }
  if (text.includes('invalid email') || text.includes('unable to validate email')) {
    return 'Введите корректный адрес электронной почты.';
  }
  if (text.includes('rate limit') || text.includes('too many requests')) {
    return 'Слишком много попыток. Подождите несколько минут и повторите.';
  }
  if (text.includes('email address not authorized') || text.includes('smtp')) {
    return 'Не удалось отправить письмо. Проверьте настройки почты в Supabase.';
  }
  if (text.includes('failed to fetch') || text.includes('networkerror')) {
    return 'Нет связи с сервером. Проверьте интернет-соединение.';
  }
  if (text.includes('same password')) {
    return 'Новый пароль должен отличаться от текущего.';
  }
  if (text.includes('code verifier') || text.includes('pkce')) {
    return 'Ссылка открыта в другом браузере. Запросите новое письмо и откройте его в том же браузере, где регистрировались.';
  }
  if (text.includes('link is invalid') || text.includes('token has expired') || text.includes('otp_expired')) {
    return 'Ссылка недействительна или устарела. Запросите новое письмо.';
  }
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [passkeyEnabled, setPasskeyEnabled] = useState(() => Boolean(getSavedPasskey()));
  const userRef = useRef<User | null>(null);

  const user = session?.user ?? null;
  userRef.current = user;

  const loadProfile = useCallback(async (current: User | null) => {
    if (!current || !isSupabaseConfigured) {
      setProfile(null);
      return;
    }
    const result = await fetchProfile(current.id);
    if (result) {
      setProfile(result);
    } else {
      // Фолбэк, если строка профиля ещё не создана триггером.
      setProfile({
        id: current.id,
        email: current.email ?? '',
        created_at: current.created_at ?? new Date().toISOString(),
      });
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let alive = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session ?? null);
      syncStoredPasskeyToken(data.session?.refresh_token);
      void loadProfile(data.session?.user ?? null).finally(() => {
        if (alive) setLoading(false);
      });
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        syncStoredPasskeyToken(nextSession?.refresh_token);
      }
      setSession(nextSession ?? null);
      setPasskeyEnabled(Boolean(getSavedPasskey()));
      void loadProfile(nextSession?.user ?? null);
      if (event === 'SIGNED_OUT') setProfile(null);
    });

    return () => {
      alive = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(translateAuthError(error.message, error.code));
    if (data.session && data.user && !data.user.email_confirmed_at) {
      await supabase.auth.signOut({ scope: 'local' });
      throw new Error(
        'Электронная почта ещё не подтверждена. Перейдите по ссылке из письма, затем войдите снова.',
      );
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/confirm`,
      },
    });
    if (error) throw new Error(translateAuthError(error.message, error.code));

    // Если подтверждение почты включено, Supabase не создаёт сессию — выходить не нужно.
    // Раньше здесь вызывался signOut, который вместе с сессией удалял PKCE code verifier
    // и делал ссылку из письма нерабочей.
    const needsConfirmation = Boolean(data.user && !data.user.email_confirmed_at);
    return { needsConfirmation };
  }, []);

  /**
   * Подтверждение почты по ссылке вида /auth/confirm?token_hash=...&type=signup.
   * Работает в любом браузере и на любом устройстве.
   */
  const confirmEmailLink = useCallback(async (tokenHash: string, type: EmailOtpType) => {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) throw new Error(translateAuthError(error.message, error.code));
    if (!data.session) {
      throw new Error('Ссылка недействительна или устарела. Запросите новое письмо.');
    }
    if (type === 'recovery') setRecoveryMode(true);
  }, []);

  const signOut = useCallback(async () => {
    const keepPasskeySession = Boolean(getSavedPasskey());
    const { error } = await supabase.auth.signOut({ scope: keepPasskeySession ? 'local' : 'global' });
    if (error && !error.message.toLowerCase().includes('session')) {
      throw new Error(translateAuthError(error.message, error.code));
    }
    setProfile(null);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(translateAuthError(error.message, error.code));
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(translateAuthError(error.message, error.code));
    setRecoveryMode(false);
  }, []);

  const resendConfirmation = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
    });
    if (error) throw new Error(translateAuthError(error.message, error.code));
  }, []);

  const enablePasskey = useCallback(async () => {
    const current = userRef.current;
    if (!current) throw new Error('Сначала войдите в аккаунт.');
    const { data } = await supabase.auth.getSession();
    const refreshToken = data.session?.refresh_token;
    if (!refreshToken) throw new Error('Не удалось получить сессию. Войдите заново.');
    await registerPasskey(current.email ?? profile?.email ?? '', refreshToken);
    setPasskeyEnabled(true);
  }, [profile?.email]);

  const disablePasskey = useCallback(() => {
    removeSavedPasskey();
    setPasskeyEnabled(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      loading,
      session,
      user,
      profile,
      emailConfirmed: Boolean(user?.email_confirmed_at),
      recoveryMode,
      passkeyEnabled,
      passkeySupported: typeof window !== 'undefined' && window.isSecureContext,
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
      updatePassword,
      resendConfirmation,
      confirmEmailLink,
      enablePasskey,
      disablePasskey,
      clearRecoveryMode: () => setRecoveryMode(false),
      refreshProfile: () => loadProfile(userRef.current),
    }),
    [
      loading,
      session,
      user,
      profile,
      recoveryMode,
      passkeyEnabled,
      signIn,
      signUp,
      signOut,
      sendPasswordReset,
      updatePassword,
      resendConfirmation,
      confirmEmailLink,
      enablePasskey,
      disablePasskey,
      loadProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
