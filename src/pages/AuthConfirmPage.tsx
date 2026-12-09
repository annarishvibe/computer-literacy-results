import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { EmailOtpType } from '@supabase/supabase-js';
import { useAuth } from '../context/AuthContext';
import { initialAuthHashError } from '../lib/supabase';
import { Logo, Screen } from '../components/Layout';
import { TextField } from '../components/TextField';
import { AlertIcon, CheckIcon, MailIcon, SpinnerIcon } from '../components/Icons';

const OTP_TYPES: EmailOtpType[] = ['signup', 'email', 'recovery', 'invite', 'magiclink', 'email_change'];

function parseOtpType(value: string | null): EmailOtpType {
  return OTP_TYPES.includes(value as EmailOtpType) ? (value as EmailOtpType) : 'signup';
}

/**
 * Страница после перехода по ссылке из письма.
 *
 * Поддерживаются оба варианта ссылок Supabase:
 *  - `?token_hash=...&type=signup` — проверяем сами через verifyOtp,
 *    работает в любом браузере и на любом устройстве;
 *  - `#access_token=...` — Supabase разбирает токены сам (detectSessionInUrl).
 */
export function AuthConfirmPage() {
  const { session, loading, recoveryMode, confirmEmailLink, resendConfirmation } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const tokenHash = params.get('token_hash');
  const otpType = parseOtpType(params.get('type'));
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const urlError =
    params.get('error_description') ||
    params.get('error') ||
    hashParams.get('error_description') ||
    hashParams.get('error') ||
    initialAuthHashError;
  const urlErrorCode = params.get('error_code') || hashParams.get('error_code') || '';

  const [phase, setPhase] = useState<'idle' | 'verifying' | 'done' | 'error'>(
    tokenHash ? 'verifying' : urlError ? 'error' : 'idle',
  );
  const [message, setMessage] = useState<string | null>(
    urlError
      ? urlErrorCode === 'otp_expired'
        ? 'Срок действия ссылки истёк или она уже использована. Запросите новое письмо.'
        : initialAuthHashError ?? 'Ссылка недействительна. Запросите новое письмо.'
      : null,
  );
  const [graceOver, setGraceOver] = useState(false);
  const [email, setEmail] = useState('');
  const [resendBusy, setResendBusy] = useState(false);
  const [resendSent, setResendSent] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setGraceOver(true), 6000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!tokenHash || started.current) return;
    started.current = true;
    confirmEmailLink(tokenHash, otpType)
      .then(() => setPhase('done'))
      .catch((error: unknown) => {
        setPhase('error');
        setMessage(error instanceof Error ? error.message : 'Не удалось подтвердить почту.');
      });
  }, [tokenHash, otpType, confirmEmailLink]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      navigate(recoveryMode || otpType === 'recovery' ? '/reset-password' : '/', { replace: true });
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [session, recoveryMode, otpType, navigate]);

  async function handleResend(event: FormEvent) {
    event.preventDefault();
    if (resendBusy) return;
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      setResendError('Введите корректный адрес электронной почты.');
      return;
    }
    setResendBusy(true);
    setResendError(null);
    try {
      await resendConfirmation(value);
      setResendSent(true);
    } catch (error) {
      setResendError(error instanceof Error ? error.message : 'Не удалось отправить письмо.');
    } finally {
      setResendBusy(false);
    }
  }

  const success = Boolean(session) || phase === 'done';
  const pending = !success && phase !== 'error' && (phase === 'verifying' || loading || !graceOver);

  return (
    <Screen>
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-[440px] flex-col justify-center py-6">
        <div className="mb-5 flex justify-center">
          <Logo size="lg" />
        </div>
        <div className="glass glass-strong animate-fade-up rounded-[32px] p-6 text-center shadow-lift sm:p-7">
          {success ? (
            <>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/85 text-white shadow-lg shadow-emerald-800/25">
                <CheckIcon className="h-8 w-8" />
              </div>
              <h1 className="text-[22px] font-semibold tracking-tight text-ink">
                {recoveryMode || otpType === 'recovery' ? 'Почта подтверждена' : 'Аккаунт активирован'}
              </h1>
              <p className="mt-2 text-[14.5px] text-ink/65">
                {recoveryMode || otpType === 'recovery'
                  ? 'Сейчас можно задать новый пароль.'
                  : 'Почта подтверждена. Открываем приложение…'}
              </p>
            </>
          ) : pending ? (
            <>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-white/60 text-brand-700">
                <SpinnerIcon className="h-8 w-8" />
              </div>
              <h1 className="text-[22px] font-semibold tracking-tight text-ink">Подтверждаем почту…</h1>
              <p className="mt-2 text-[14.5px] text-ink/65">Это займёт несколько секунд.</p>
            </>
          ) : (
            <>
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/25 text-amber-800">
                <AlertIcon className="h-7 w-7" />
              </div>
              <h1 className="text-[21px] font-semibold tracking-tight text-ink">Ссылка не сработала</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-ink/70">
                {message ?? 'Ссылка уже использована или истекла. Запросите новое письмо — оно придёт на вашу почту.'}
              </p>

              {otpType !== 'recovery' ? (
                <form onSubmit={handleResend} className="mt-5 space-y-3 text-left" noValidate>
                  <TextField
                    label="Электронная почта"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    placeholder="you@example.com"
                    autoComplete="email"
                    inputMode="email"
                    icon={<MailIcon className="h-[18px] w-[18px]" />}
                    error={resendError}
                    required
                  />
                  <button type="submit" disabled={resendBusy} className="btn btn-primary h-[54px] w-full text-[15px]">
                    {resendBusy ? <SpinnerIcon /> : <MailIcon className="h-5 w-5" />}
                    {resendBusy ? 'Отправляем…' : 'Отправить письмо повторно'}
                  </button>
                  {resendSent ? (
                    <p className="flex items-start gap-1.5 rounded-2xl bg-emerald-100/70 px-3.5 py-3 text-left text-[13px] font-medium leading-snug text-emerald-900">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" />
                      Письмо отправлено. Перейдите по ссылке из него — теперь она работает в любом браузере.
                    </p>
                  ) : null}
                </form>
              ) : null}

              <Link to="/login" className="btn btn-ghost mt-3 h-[52px] w-full text-[15px]">
                Перейти ко входу
              </Link>
            </>
          )}
        </div>
        <div className="mx-auto mt-4 w-fit max-w-full rounded-2xl bg-white/55 px-4 py-2.5 text-center text-[12px] leading-relaxed text-ink/80 shadow-[0_10px_24px_-18px_rgba(8,34,92,0.55)] backdrop-blur-sm">
          <Link
            to="/"
            className="inline-flex min-h-[32px] items-center font-semibold text-brand-800 underline decoration-brand-800/40 underline-offset-2 transition hover:decoration-brand-800"
          >
            ← На главную
          </Link>
          <span className="ml-3">
            Разработчик:{' '}
            <a
              href="https://github.com/annarishvibe"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-brand-800 underline decoration-brand-800/40 underline-offset-2 transition hover:decoration-brand-800"
            >
              Аришина А.А.
            </a>
          </span>
        </div>
      </div>
    </Screen>
  );
}
