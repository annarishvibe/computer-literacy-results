import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getSavedPasskey, platformAuthenticatorAvailable, unlockWithPasskey } from '../lib/passkeys';
import { Logo, Screen } from '../components/Layout';
import { PasswordField } from '../components/PasswordField';
import { TextField } from '../components/TextField';
import {
  AlertIcon,
  CheckIcon,
  FingerprintIcon,
  MailIcon,
  ShieldIcon,
  SpinnerIcon,
} from '../components/Icons';

type Mode = 'signin' | 'signup';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function AuthPage() {
  const navigate = useNavigate();
  const { signIn, signUp, resendConfirmation } = useAuth();
  const toast = useToast();

  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirm?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resendBusy, setResendBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resendFromErrorBusy, setResendFromErrorBusy] = useState(false);
  const [resendFromErrorNote, setResendFromErrorNote] = useState<string | null>(null);

  const [savedPasskey] = useState(() => getSavedPasskey());
  const [biometryReady, setBiometryReady] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [passkeyError, setPasskeyError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    platformAuthenticatorAvailable().then((available) => {
      if (mounted) setBiometryReady(available);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  function validate(): boolean {
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = 'Введите корректный адрес электронной почты.';
    if (password.length < 6) next.password = 'Пароль должен содержать минимум 6 символов.';
    if (mode === 'signup' && confirm !== password) next.confirm = 'Пароли не совпадают.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!validate()) return;
    setBusy(true);
    setErrors({});
    setResendFromErrorNote(null);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
        toast.success('Вы вошли в аккаунт');
        navigate('/', { replace: true });
      } else {
        const { needsConfirmation } = await signUp(email, password);
        if (needsConfirmation) {
          setSentTo(email.trim());
          setCooldown(45);
        } else {
          toast.success('Аккаунт создан');
          navigate('/', { replace: true });
        }
      }
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Не удалось выполнить вход.' });
    } finally {
      setBusy(false);
    }
  }

  async function handlePasskey() {
    setPasskeyBusy(true);
    setPasskeyError(null);
    try {
      await unlockWithPasskey();
      toast.success('Вход по Face ID выполнен');
      navigate('/', { replace: true });
    } catch (error) {
      setPasskeyError(error instanceof Error ? error.message : 'Не удалось войти по Face ID.');
    } finally {
      setPasskeyBusy(false);
    }
  }

  async function handleResend() {
    if (!sentTo || resendBusy || cooldown > 0) return;
    setResendBusy(true);
    try {
      await resendConfirmation(sentTo);
      toast.success('Письмо отправлено повторно');
      setCooldown(60);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось отправить письмо.');
    } finally {
      setResendBusy(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setErrors({});
    setSentTo(null);
    setPassword('');
    setConfirm('');
    setResendFromErrorNote(null);
  }

  async function handleResendFromError() {
    if (resendFromErrorBusy || cooldown > 0) return;
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setResendFromErrorNote('Введите адрес почты, указанный при регистрации.');
      return;
    }
    setResendFromErrorBusy(true);
    setResendFromErrorNote(null);
    try {
      await resendConfirmation(value);
      setResendFromErrorNote('Письмо отправлено повторно. Проверьте почту и папку «Спам».');
      setCooldown(45);
    } catch (error) {
      setResendFromErrorNote(error instanceof Error ? error.message : 'Не удалось отправить письмо.');
    } finally {
      setResendFromErrorBusy(false);
    }
  }

  function goBack() {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  }

  const emailNotConfirmed = Boolean(errors.form && /не подтверждена/i.test(errors.form));

  if (sentTo) {
    return (
      <Screen>
        <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-[440px] flex-col justify-center py-6">
          <div className="glass glass-strong animate-fade-up rounded-[32px] p-6 text-center sm:p-8">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-600/85 text-white shadow-lg shadow-brand-700/30">
              <MailIcon className="h-8 w-8" />
            </div>
            <h1 className="text-[24px] font-semibold tracking-tight text-ink">Проверьте почту</h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink/80">
              Мы отправили ссылку для подтверждения на{' '}
              <span className="font-semibold text-ink">{sentTo}</span>. Перейдите по ссылке из письма —
              после этого аккаунт активируется.
            </p>
            <p className="mt-3 rounded-2xl bg-white/55 px-4 py-3 text-[13px] leading-relaxed text-ink/80">
              Письма нет? Проверьте папку «Спам» и правильность адреса. Отправить письмо повторно можно
              через минуту.
            </p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={handleResend}
                disabled={resendBusy || cooldown > 0}
                className="btn btn-primary h-[54px] w-full text-[15px]"
              >
                {resendBusy ? <SpinnerIcon /> : cooldown > 0 ? null : <MailIcon className="h-5 w-5" />}
                {resendBusy
                  ? 'Отправляем…'
                  : cooldown > 0
                    ? `Отправить снова через ${cooldown} с`
                    : 'Отправить письмо снова'}
              </button>
              <button type="button" onClick={() => switchMode('signin')} className="btn btn-ghost h-[54px] w-full text-[15px]">
                Вернуться ко входу
              </button>
            </div>
          </div>
          <div className="mx-auto mt-5 w-fit max-w-full rounded-2xl bg-white/55 px-4 py-2.5 text-center text-[12px] leading-relaxed text-ink/80 shadow-[0_10px_24px_-18px_rgba(8,34,92,0.55)] backdrop-blur-sm">
            <p className="flex items-center justify-center gap-1.5">
              <ShieldIcon className="h-3.5 w-3.5" />
              До подтверждения почты доступ к данным закрыт
            </p>
            <p className="mt-1">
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
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-[440px] flex-col justify-center py-6">
        <div className="mb-6 flex flex-col items-center text-center animate-fade-up">
          <Logo size="lg" />
          <h1 className="mt-4 text-[19px] font-semibold uppercase leading-tight tracking-[0.2em] text-white drop-shadow-[0_3px_14px_rgba(8,34,92,0.55)] sm:text-[21px]">
            Компьютерная азбука
          </h1>
          <p className="mt-1.5 text-[15px] font-semibold uppercase tracking-[0.3em] text-white drop-shadow-[0_2px_10px_rgba(8,34,92,0.5)]">Итоги</p>
        </div>

        <div className="glass glass-strong animate-fade-up rounded-[32px] p-5 shadow-lift sm:p-7">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-white/30 p-1" role="tablist" aria-label="Вход или регистрация">
            {(['signin', 'signup'] as Mode[]).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={mode === item}
                onClick={() => switchMode(item)}
                className={`rounded-[14px] py-2.5 text-[14px] font-semibold transition-all duration-300 ${
                  mode === item
                    ? 'bg-white/85 text-brand-700 shadow-[0_6px_16px_-10px_rgba(8,34,92,0.6)]'
                    : 'text-ink/80 hover:text-ink'
                }`}
              >
                {item === 'signin' ? 'Вход' : 'Регистрация'}
              </button>
            ))}
          </div>

          {savedPasskey && biometryReady ? (
            <div className="mb-5">
              <button
                type="button"
                onClick={handlePasskey}
                disabled={passkeyBusy}
                className="btn h-[56px] w-full text-[15px]"
              >
                {passkeyBusy ? <SpinnerIcon /> : <FingerprintIcon className="h-[22px] w-[22px] text-brand-700" />}
                {passkeyBusy ? 'Проверяем Face ID…' : 'Войти по Face ID'}
              </button>
              {savedPasskey.email ? (
                <p className="mt-2 text-center text-[12px] text-ink/75">{savedPasskey.email}</p>
              ) : null}
              {passkeyError ? (
                <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-red-100/70 px-3 py-2 text-[12.5px] font-medium text-red-800">
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  {passkeyError}
                </p>
              ) : null}
              <div className="my-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/60">
                <span className="h-px flex-1 bg-ink/15" />
                или по паролю
                <span className="h-px flex-1 bg-ink/15" />
              </div>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <TextField
              label="Электронная почта"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              autoComplete="email"
              inputMode="email"
              icon={<MailIcon className="h-[18px] w-[18px]" />}
              error={errors.email}
              required
            />

            <PasswordField
              value={password}
              onChange={setPassword}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              placeholder={mode === 'signin' ? 'Введите пароль' : 'Придумайте пароль'}
              error={errors.password}
              hint={mode === 'signup' ? 'Минимум 6 символов' : undefined}
            />

            {mode === 'signup' ? (
              <PasswordField
                label="Повторите пароль"
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
                placeholder="Повторите пароль"
                error={errors.confirm}
              />
            ) : null}

            {errors.form ? (
              <div className="rounded-2xl bg-red-100/80 px-3.5 py-3 text-[13.5px] font-medium leading-snug text-red-800">
                <div className="flex items-start gap-2">
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errors.form}</span>
                </div>

                {emailNotConfirmed ? (
                  <div className="mt-2.5 border-t border-red-900/10 pt-2.5">
                    {cooldown > 0 ? (
                      <p className="text-[12.5px] font-normal leading-relaxed text-red-800/80">
                        Письмо можно отправить повторно через {cooldown} с.
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendFromError}
                        disabled={resendFromErrorBusy}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-[12.5px] font-semibold underline decoration-red-800/40 underline-offset-4 transition hover:decoration-red-800 disabled:opacity-60"
                      >
                        {resendFromErrorBusy ? <SpinnerIcon className="h-3.5 w-3.5" /> : <MailIcon className="h-3.5 w-3.5" />}
                        {resendFromErrorBusy ? 'Отправляем…' : 'Отправить письмо повторно'}
                      </button>
                    )}
                    {resendFromErrorNote ? (
                      <p className="mt-1.5 text-[12.5px] font-normal leading-relaxed text-red-900/80">{resendFromErrorNote}</p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <button type="submit" disabled={busy} className="btn btn-primary h-[56px] w-full text-[16px]">
              {busy ? <SpinnerIcon /> : <CheckIcon className="h-5 w-5" />}
              {busy ? 'Подождите…' : mode === 'signin' ? 'Войти' : 'Зарегистрироваться'}
            </button>

            <div className="flex items-center justify-between gap-3">
              <Link
                to="/forgot-password"
                className="inline-flex min-h-[36px] items-center text-[13px] font-semibold text-brand-800 underline decoration-brand-800/40 underline-offset-4 transition hover:decoration-brand-800"
              >
                Забыли пароль?
              </Link>
              <button
                type="button"
                onClick={goBack}
                className="inline-flex min-h-[36px] items-center text-[13px] font-semibold text-brand-800 underline decoration-brand-800/40 underline-offset-4 transition hover:decoration-brand-800"
              >
                ← Вернуться назад
              </button>
            </div>

            <div className="flex items-center justify-between pt-1 text-[13.5px]">
              <span className="text-ink/75">
                {mode === 'signin' ? 'Нет аккаунта?' : 'Письмо с подтверждением придёт на почту'}
              </span>
              <button
                type="button"
                onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
                className="font-semibold text-brand-700 underline decoration-brand-700/30 underline-offset-4 transition hover:decoration-brand-700"
              >
                {mode === 'signin' ? 'Регистрация' : 'Вход'}
              </button>
            </div>
          </form>
        </div>

        <div className="mx-auto mt-5 w-fit max-w-full rounded-2xl bg-white/55 px-4 py-2.5 text-center text-[12px] leading-relaxed text-ink/80 shadow-[0_10px_24px_-18px_rgba(8,34,92,0.55)] backdrop-blur-sm">
          <p className="flex items-center justify-center gap-1.5">
            <ShieldIcon className="h-3.5 w-3.5" />
            Данные хранятся в защищённом облаке Supabase
          </p>
          <p className="mt-1">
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
        {savedPasskey && !biometryReady ? (
          <p className="caption-glass mx-auto mt-2 flex text-center text-[12px] font-medium">
            Face ID доступен на устройстве с биометрией и по защищённому соединению.
          </p>
        ) : null}
      </div>
    </Screen>
  );
}
