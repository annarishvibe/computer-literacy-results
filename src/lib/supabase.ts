import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/**
 * true, если в окружении заданы корректные параметры Supabase.
 * Секретный service_role ключ в клиенте НЕ используется — только публичный anon key.
 */
export const isSupabaseConfigured = /^https?:\/\/.+/.test(rawUrl) && rawKey.length > 40;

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
      flowType: 'pkce',
      storageKey: 'cla-itogi-auth',
    },
    global: {
      headers: { 'x-application-name': 'computer-literacy-results' },
    },
  },
);
