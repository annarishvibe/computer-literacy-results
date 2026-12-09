import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStatistics } from '../context/StatisticsContext';
import { useToast } from '../context/ToastContext';
import { BrandHeader, Screen } from '../components/Layout';
import { MetricGrid } from '../components/Metrics';
import {
  AlertIcon,
  ArchiveIcon,
  ChevronRightIcon,
  FingerprintIcon,
  LogOutIcon,
  PlusIcon,
  ShieldIcon,
  SparklesIcon,
  SpinnerIcon,
} from '../components/Icons';
import { formatDateRange, formatNumber, plural, pluralUsers, totalsOf } from '../lib/format';
import { platformAuthenticatorAvailable } from '../lib/passkeys';

export function HomePage() {
  const navigate = useNavigate();
  const { user, profile, signOut, passkeyEnabled, enablePasskey, disablePasskey } = useAuth();
  const { groups, loading, error, reload } = useStatistics();
  const toast = useToast();

  const [biometryAvailable, setBiometryAvailable] = useState(false);
  const [biometryBusy, setBiometryBusy] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    platformAuthenticatorAvailable().then((available) => {
      if (mounted) setBiometryAvailable(available);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const latest = groups[0] ?? null;
  const totals = totalsOf(groups);
  const email = profile?.email || user?.email || '';
  const initial = email.trim().charAt(0).toUpperCase() || 'А';
  const registeredAt = profile?.created_at || user?.created_at || '';

  async function handleTogglePasskey() {
    if (biometryBusy) return;
    if (passkeyEnabled) {
      disablePasskey();
      toast.info('Вход по Face ID отключён на этом устройстве');
      return;
    }
    setBiometryBusy(true);
    try {
      await enablePasskey();
      toast.success('Face ID подключён — теперь можно входить без пароля');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось включить Face ID.');
    } finally {
      setBiometryBusy(false);
    }
  }

  async function handleSignOut() {
    setLogoutBusy(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось выйти из аккаунта.');
    } finally {
      setLogoutBusy(false);
    }
  }

  return (
    <Screen>
      <div className="flex items-center justify-between gap-3 animate-fade-up">
        <div className="rounded-[22px] bg-white/60 px-3 py-2 shadow-[0_14px_30px_-24px_rgba(8,34,92,0.85)] backdrop-blur-sm">
          <BrandHeader />
        </div>
        <span className="chip hidden sm:inline-flex">
          <SparklesIcon className="h-3.5 w-3.5" />
          {totals.years > 0 ? `${totals.years} ${plural(totals.years, ['год', 'года', 'лет'])} в архиве` : 'Новый аккаунт'}
        </span>
      </div>

      <section className="mt-7 animate-fade-up sm:mt-10">
        <p className="caption-glass text-[11px] font-semibold uppercase tracking-[0.24em]">Статистика программы</p>
        <h1 className="mt-2 text-[34px] font-semibold uppercase leading-[0.98] tracking-[-0.01em] text-white drop-shadow-[0_4px_18px_rgba(8,34,92,0.55)] sm:text-[52px]">
          Компьютерная
          <br />
          азбука
        </h1>
        <p className="mt-3 text-[15px] font-semibold uppercase tracking-[0.28em] text-white drop-shadow-[0_2px_10px_rgba(8,34,92,0.5)]">Итоги</p>
      </section>

      <div className="mt-6 grid gap-3 animate-fade-up sm:mt-8 sm:grid-cols-2">
        <Link
          to="/add"
          className="group relative flex items-center gap-4 overflow-hidden rounded-[26px] border border-white/60 bg-white/60 p-4 backdrop-blur-2xl transition-all duration-300 ease-apple hover:-translate-y-0.5 hover:bg-white/70 active:scale-[0.99] sm:p-5"
          style={{
            boxShadow:
              '0 26px 50px -28px rgba(8,34,92,0.8), inset 0 1px 0 rgba(255,255,255,0.75)',
          }}
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] border border-white/70 bg-white/65 text-brand-700 shadow-inner">
            <PlusIcon className="h-7 w-7" />
          </span>
          <span className="min-w-0 flex-1 text-left">
            <span className="block text-[18px] font-semibold tracking-tight text-ink">Добавить данные</span>
            <span className="mt-0.5 block text-[13px] leading-snug text-ink/85">Новый период обучения</span>
          </span>
          <ChevronRightIcon className="h-5 w-5 shrink-0 text-ink/65 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>

        <Link
          to="/archive"
          className="group relative flex items-center gap-4 overflow-hidden rounded-[26px] border border-white/60 bg-white/60 p-4 backdrop-blur-2xl transition-all duration-300 ease-apple hover:-translate-y-0.5 hover:bg-white/70 active:scale-[0.99] sm:p-5"
          style={{
            boxShadow:
              '0 26px 50px -28px rgba(8,34,92,0.8), inset 0 1px 0 rgba(255,255,255,0.75)',
          }}
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] border border-white/70 bg-white/65 text-brand-700 shadow-inner">
            <ArchiveIcon className="h-7 w-7" />
          </span>
          <span className="min-w-0 flex-1 text-left">
            <span className="block text-[18px] font-semibold tracking-tight text-ink">Архив</span>
            <span className="mt-0.5 block text-[13px] leading-snug text-ink/85">
              {groups.length > 0 ? `${groups.length} ${plural(groups.length, ['год', 'года', 'лет'])} с данными` : 'Все годы и периоды'}
            </span>
          </span>
          <ChevronRightIcon className="h-5 w-5 shrink-0 text-ink/65 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      </div>

      <section className="mt-5 animate-fade-up sm:mt-6">
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-ink/85">Последние итоги</h2>
          {groups.length > 0 ? (
            <Link to="/archive" className="inline-flex min-h-[36px] items-center text-[13px] font-semibold text-brand-800 underline decoration-brand-800/40 underline-offset-4 transition hover:decoration-brand-800">
              Весь архив
            </Link>
          ) : null}
        </div>

        <div className="glass p-4 sm:p-5">
          {error ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500/15 text-red-700">
                <AlertIcon className="h-5 w-5" />
              </span>
              <p className="max-w-md text-[14px] leading-relaxed text-ink/75">{error}</p>
              <button type="button" onClick={() => void reload()} className="btn btn-ghost h-11 px-5 text-sm">
                Повторить
              </button>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-ink/80">
              <SpinnerIcon className="h-5 w-5" />
              <span className="text-sm font-medium">Загружаем статистику…</span>
            </div>
          ) : latest ? (
            <>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/72">Год</p>
                  <p className="text-[26px] font-semibold tracking-tight text-ink">{latest.year}</p>
                </div>
                <Link to={`/archive/${latest.year}`} className="btn btn-ghost h-11 px-4 text-[13.5px]">
                  Периоды
                  <ChevronRightIcon className="h-4 w-4" />
                </Link>
              </div>
              <MetricGrid users={latest.users} visits={latest.visits} lessons={latest.lessons} />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/40 pt-3.5 text-[12.5px] text-ink/80">
                <span>
                  {latest.periods} {plural(latest.periods, ['период', 'периода', 'периодов'])} обучения
                </span>
                {latest.entries[0] ? (
                  <span>{formatDateRange(latest.entries[0].start_date, latest.entries[0].end_date)}</span>
                ) : null}
              </div>
              {groups.length > 1 ? (
                <p className="mt-2 text-[12px] text-ink/65">
                  Всего за {totals.years} {plural(totals.years, ['год', 'года', 'лет'])}: {formatNumber(totals.users)}{' '}
                  {pluralUsers(totals.users)}, {formatNumber(totals.visits)}{' '}
                  {plural(totals.visits, ['посещение', 'посещения', 'посещений'])}, {formatNumber(totals.lessons)}{' '}
                  {plural(totals.lessons, ['занятие', 'занятия', 'занятий'])}.
                </p>
              ) : null}
            </>
          ) : (
            <div className="flex flex-col items-center px-2 py-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-white/45 text-brand-700">
                <SparklesIcon className="h-7 w-7" />
              </span>
              <p className="mt-3 text-[16px] font-semibold text-ink">Пока нет данных</p>
              <p className="mt-1 max-w-xs text-[13.5px] leading-relaxed text-ink/80">
                Добавьте первый период обучения — итоги за год рассчитаются автоматически.
              </p>
              <Link to="/add" className="btn btn-primary mt-4 h-[50px] px-6 text-[15px]">
                <PlusIcon className="h-5 w-5" />
                Добавить данные
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mt-5 animate-fade-up sm:mt-6">
        <div className="glass p-4 sm:p-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] border border-white/60 bg-gradient-to-br from-white/85 to-brand-100/70 text-[18px] font-semibold text-brand-700">
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-ink">{email || 'Аккаунт'}</p>
              <p className="mt-0.5 text-[12.5px] text-ink/75">
                {registeredAt ? `В аккаунте с ${new Date(registeredAt).toLocaleDateString('ru-RU')}` : 'Личный аккаунт'}
              </p>
            </div>
            <span className="chip hidden sm:inline-flex">
              <ShieldIcon className="h-3.5 w-3.5" />
              Защищено
            </span>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-white/40 pt-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white/30 px-3.5 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600/12 text-brand-700">
                <FingerprintIcon className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-ink">Вход по Face ID</p>
                <p className="text-[12px] leading-snug text-ink/75">
                  {passkeyEnabled
                    ? 'Включён на этом устройстве'
                    : biometryAvailable
                      ? 'Быстрый вход без пароля'
                      : 'Недоступен на этом устройстве'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleTogglePasskey}
                disabled={biometryBusy || (!biometryAvailable && !passkeyEnabled)}
                className={`h-10 shrink-0 rounded-full px-4 text-[13px] font-semibold transition active:scale-95 ${
                  passkeyEnabled
                    ? 'bg-white/60 text-ink/85 hover:bg-white/80'
                    : 'bg-brand-600/85 text-white shadow-md shadow-brand-700/25 hover:bg-brand-600 disabled:bg-white/40 disabled:text-ink/60 disabled:shadow-none'
                }`}
              >
                {biometryBusy ? (
                  <SpinnerIcon className="h-4 w-4" />
                ) : passkeyEnabled ? (
                  'Отключить'
                ) : (
                  'Включить'
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={logoutBusy}
              className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition hover:bg-white/30 active:scale-[0.995]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/55 text-ink/85">
                {logoutBusy ? <SpinnerIcon className="h-[18px] w-[18px]" /> : <LogOutIcon className="h-[18px] w-[18px]" />}
              </span>
              <span className="flex-1 text-[14px] font-semibold text-ink">
                {logoutBusy ? 'Выходим…' : 'Выйти из аккаунта'}
              </span>
              <ChevronRightIcon className="h-4 w-4 text-ink/35" />
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-5 w-fit max-w-full rounded-2xl bg-white/55 px-4 py-3 text-center text-[11.5px] leading-relaxed text-ink/80 shadow-[0_10px_24px_-18px_rgba(8,34,92,0.55)] backdrop-blur-sm">
        <p className="font-semibold text-ink/90">Компьютерная азбука · Итоги</p>
        <p className="mt-0.5">Данные хранятся в Supabase и доступны только вам</p>
        <p className="mt-0.5">
          Разработчик:{' '}
          <a
            href="https://github.com/annarishvibe"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-brand-800 underline decoration-brand-800/40 underline-offset-2 transition hover:decoration-brand-800"
          >
            Аришина А.А.
          </a>
        </p>
      </div>
    </Screen>
  );
}
