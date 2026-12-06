import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Logo, Screen } from '../components/Layout';
import { AlertIcon, CheckIcon, SpinnerIcon } from '../components/Icons';

/**
 * Страница после перехода по ссылке подтверждения email.
 * Supabase сам разбирает токен из адреса (detectSessionInUrl), здесь показываем результат.
 */
export function AuthConfirmPage() {
  const { session, loading, recoveryMode } = useAuth();
  const navigate = useNavigate();
  const [graceOver, setGraceOver] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setGraceOver(true), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      navigate(recoveryMode ? '/reset-password' : '/', { replace: true });
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [session, recoveryMode, navigate]);

  const pending = loading || (!session && !graceOver);

  return (
    <Screen>
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-[440px] flex-col justify-center py-6">
        <div className="mb-5 flex justify-center">
          <Logo size="lg" />
        </div>
        <div className="glass glass-strong animate-fade-up rounded-[32px] p-7 text-center shadow-lift">
          {pending ? (
            <>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-white/60 text-brand-700">
                <SpinnerIcon className="h-8 w-8" />
              </div>
              <h1 className="text-[22px] font-semibold tracking-tight text-ink">Подтверждаем почту…</h1>
              <p className="mt-2 text-[14.5px] text-ink/65">Это займёт несколько секунд.</p>
            </>
          ) : session ? (
            <>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/85 text-white shadow-lg shadow-emerald-800/25">
                <CheckIcon className="h-8 w-8" />
              </div>
              <h1 className="text-[22px] font-semibold tracking-tight text-ink">
                {recoveryMode ? 'Почта подтверждена' : 'Аккаунт активирован'}
              </h1>
              <p className="mt-2 text-[14.5px] text-ink/65">Открываем приложение…</p>
            </>
          ) : (
            <>
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/25 text-amber-800">
                <AlertIcon className="h-7 w-7" />
              </div>
              <h1 className="text-[21px] font-semibold tracking-tight text-ink">Ссылка не сработала</h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink/70">
                Возможно, ссылка уже использована или истекла. Войдите в аккаунт — если почта не подтверждена,
                мы предложим отправить письмо повторно.
              </p>
              <Link to="/login" className="btn btn-primary mt-5 h-[54px] w-full text-[15px]">
                Перейти ко входу
              </Link>
            </>
          )}
        </div>
      </div>
    </Screen>
  );
}
