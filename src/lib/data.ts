import { supabase } from './supabase';
import type { StatEntry, StatInput, Profile } from './types';

function messageFor(error: { message?: string; code?: string; details?: string | null }): string {
  const code = error.code ?? '';
  const raw = (error.message ?? '').toLowerCase();

  if (code === 'PGRST205' || raw.includes('could not find the table')) {
    return 'Таблица statistics не найдена. Выполните SQL из supabase/migrations/0001_init.sql в Supabase SQL Editor.';
  }
  if (code === '42501' || raw.includes('row-level security')) {
    return 'Нет доступа к записи. Проверьте, что вы вошли в свой аккаунт.';
  }
  if (code === '23514' || raw.includes('violates check constraint')) {
    return 'Данные не прошли проверку: проверьте год, даты и значения показателей.';
  }
  if (raw.includes('failed to fetch') || raw.includes('networkerror') || raw.includes('load failed')) {
    return 'Не удалось связаться с базой данных. Проверьте интернет-соединение и повторите попытку.';
  }
  if (raw.includes('jwt') && (raw.includes('expired') || raw.includes('invalid'))) {
    return 'Сессия истекла. Войдите в аккаунт заново.';
  }
  return error.message || 'Неизвестная ошибка. Попробуйте ещё раз.';
}

export class DataError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = 'DataError';
    this.code = code;
  }
}

/** Все записи текущего пользователя. RLS на стороне Supabase не отдаст чужие строки. */
export async function fetchStatistics(): Promise<StatEntry[]> {
  const { data, error } = await supabase
    .from('statistics')
    .select('id,user_id,year,start_date,end_date,users_count,visits_count,lessons_count,created_at,updated_at')
    .order('year', { ascending: false })
    .order('start_date', { ascending: false });

  if (error) throw new DataError(messageFor(error), error.code);
  return (data ?? []) as StatEntry[];
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id,email,created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    // Профиль не критичен для работы приложения — не блокируем интерфейс.
    console.warn('profile fetch failed:', error.message);
    return null;
  }
  return (data as Profile | null) ?? null;
}

export async function createStatistic(input: StatInput): Promise<StatEntry> {
  const { data, error } = await supabase
    .from('statistics')
    .insert({
      year: input.year,
      start_date: input.start_date,
      end_date: input.end_date,
      users_count: input.users_count,
      visits_count: input.visits_count,
      lessons_count: input.lessons_count,
    })
    .select('*')
    .single();

  if (error) throw new DataError(messageFor(error), error.code);
  return data as StatEntry;
}

export async function updateStatistic(id: string, input: StatInput): Promise<StatEntry> {
  const { data, error } = await supabase
    .from('statistics')
    .update({
      year: input.year,
      start_date: input.start_date,
      end_date: input.end_date,
      users_count: input.users_count,
      visits_count: input.visits_count,
      lessons_count: input.lessons_count,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new DataError(messageFor(error), error.code);
  return data as StatEntry;
}

export async function deleteStatistic(id: string): Promise<void> {
  const { error } = await supabase.from('statistics').delete().eq('id', id);
  if (error) throw new DataError(messageFor(error), error.code);
}

export async function fetchStatisticById(id: string): Promise<StatEntry | null> {
  const { data, error } = await supabase.from('statistics').select('*').eq('id', id).maybeSingle();
  if (error) throw new DataError(messageFor(error), error.code);
  return (data as StatEntry | null) ?? null;
}
