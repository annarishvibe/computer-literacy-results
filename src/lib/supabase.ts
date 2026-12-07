import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/**
 * true, если в окружении заданы корректные параметры Supabase.
 * Секретный service_role ключ в клиенте НЕ используется — только публичный anon key.
 */
export const isSupabaseConfigured = /^https?:\/\/.+/.test(rawUrl) && rawKey.length > 40;

/**
 * Ошибка из хэша адреса (например, истёкшая ссылка из письма).
 * Читаем её синхронно до создания клиента: supabase-js при обработке
 * редиректа очищает адрес, и сообщение об ошибке иначе теряется.
 */
export const initialAuthHashError: string | null = (() => {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return null;
  const hashParams = new URLSearchParams(hash);
  const code = hashParams.get('error_code') ?? '';
  const description = hashParams.get('error_description') ?? hashParams.get('error');
  if (!code && !description) return null;
  if (code === 'otp_expired') {
    return 'Срок действия ссылки истёк или она уже использована. Запросите новое письмо.';
  }
  return 'Ссылка недействительна. Запросите новое письмо.';
})();

export const supabase = createClient(
  isSupabaseConfigured ? rawUrl : 'https://placeholder.supabase.co',
  isSupabaseConfigured
    ? rawKey
    : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder.placeholder',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // Ссылки из писем подтверждения и сброса пароля должны открываться
      // в любом браузере и на любом устройстве. В implicit-режиме токены
      // приходят во фрагменте адреса и не зависят от хранилища браузера,
      // где выполнялась регистрация (в отличие от PKCE code verifier).
      flowType: 'implicit',
      storageKey: 'cla-itogi-auth',
    },
    global: {
      headers: { 'x-application-name': 'computer-literacy-results' },
    },
  },
);
