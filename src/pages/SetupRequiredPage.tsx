import { useState } from 'react';
import { Screen, Logo } from '../components/Layout';
import { AlertIcon, CheckIcon, ShieldIcon } from '../components/Icons';

const SQL_HINT = `VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>`;

export function SetupRequiredPage() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(SQL_HINT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Screen>
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-2xl flex-col justify-center py-6">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo size="lg" />
          <h1 className="mt-4 text-[17px] font-semibold uppercase tracking-[0.2em] text-white drop-shadow-[0_3px_14px_rgba(8,34,92,0.5)]">Компьютерная азбука</h1>
          <p className="caption-glass mt-2 text-[13px] uppercase tracking-[0.3em]">Итоги</p>
        </div>

        <div className="glass glass-strong animate-fade-up rounded-[32px] p-6 shadow-lift sm:p-8">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/30 text-amber-900">
              <AlertIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[21px] font-semibold tracking-tight text-ink">Нужно подключить Supabase</h2>
              <p className="text-[13px] text-ink/80">Приложение не нашло параметры подключения к базе данных.</p>
            </div>
          </div>

          <ol className="space-y-3 text-[14px] leading-relaxed text-ink/75">
            <li className="rounded-2xl bg-white/35 p-3.5">
              <span className="font-semibold text-ink">1. Создайте проект Supabase</span>
              <br />
              supabase.com → New project. Скопируйте Project URL и anon public key из раздела Project
              Settings → API.
            </li>
            <li className="rounded-2xl bg-white/35 p-3.5">
              <span className="font-semibold text-ink">2. Выполните SQL-миграцию</span>
              <br />
              Файл <code className="rounded bg-white/60 px-1">supabase/migrations/0001_init.sql</code> — вставьте
              его в Supabase SQL Editor и запустите. Он создаёт таблицы, RLS-политики и триггеры.
            </li>
            <li className="rounded-2xl bg-white/35 p-3.5">
              <span className="font-semibold text-ink">3. Добавьте переменные окружения</span>
              <br />
              Создайте файл <code className="rounded bg-white/60 px-1">.env</code> в корне проекта и укажите
              значения. Для Vercel — Project Settings → Environment Variables.
              <button
                type="button"
                onClick={copy}
                className="mt-2 flex w-full items-center justify-between gap-2 rounded-xl bg-[#0B2545]/85 px-3 py-2 text-left font-mono text-[11.5px] leading-relaxed text-white/90"
              >
                <span className="whitespace-pre-wrap break-all">{SQL_HINT}</span>
                <span className="shrink-0 rounded-lg bg-white/15 px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wide">
                  {copied ? 'Скопировано' : 'Копировать'}
                </span>
              </button>
            </li>
          </ol>

          <div className="mt-4 flex items-start gap-2 rounded-2xl bg-white/40 px-3.5 py-3 text-[12.5px] text-ink/82">
            <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Используется только публичный anon key. Секретный service_role ключ в приложении не нужен и не
              должен попадать в клиентский код.
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2 text-[12.5px] font-medium text-emerald-800">
            <CheckIcon className="h-4 w-4" />
            После настройки перезапустите приложение
          </div>
        </div>
      </div>
    </Screen>
  );
}
