import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Screen } from '../components/Layout';
import { TextField } from '../components/TextField';
import { AlertIcon, CheckIcon, MailIcon, ShieldIcon, SpinnerIcon } from '../components/Icons';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!EMAIL_RE.test(email.trim())) {
      setError('Введите корректный адрес электронной почты.');
      return;
    }
    setError(null);
    setFormError(null);
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Не удалось отправить письмо.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-[440px] flex-col justify-center py-6">
        <div className="mb-4">
          <Link to="/login" className="btn btn-ghost h-11 px-4 text-sm font-semibold">
            ← Ко входу
          </Link>
        </div>

        <div className="glass glass-strong animate-fade-up rounded-[32px] p-6 shadow-lift sm:p-7">
          {sent ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-600/85 text-white shadow-lg shadow-brand-700/30">
                <MailIcon className="h-8 w-8" />
              </div>
              <h1 className="text-[24px] font-semibold tracking-tight text-ink">Письмо отправлено</h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink/85">
                Если аккаунт с адресом <span className="font-semibold text-ink">{email}</span> существует, мы
                отправили ссылку для создания нового пароля. Ссылка действует ограниченное время.
              </p>
              <Link to="/login" className="btn btn-primary mt-5 h-[54px] w-full text-[15px]">
                Вернуться ко входу
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-[26px] font-semibold tracking-tight text-ink">Восстановление пароля</h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink/82">
                Укажите почту, на которую зарегистрирован аккаунт. Мы отправим ссылку для создания нового
                пароля.
              </p>
              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <TextField
                  label="Электронная почта"
                  type="email"
                  value={email}
                  onChange={setEmail}
                  placeholder="you@example.com"
                  autoComplete="email"
                  inputMode="email"
                  icon={<MailIcon className="h-[18px] w-[18px]" />}
                  error={error}
                  required
                />
                {formError ? (
                  <div className="flex items-start gap-2 rounded-2xl bg-red-100/80 px-3.5 py-3 text-[13.5px] font-medium leading-snug text-red-800">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                ) : null}
                <button type="submit" disabled={busy} className="btn btn-primary h-[56px] w-full text-[16px]">
                  {busy ? <SpinnerIcon /> : <CheckIcon className="h-5 w-5" />}
                  {busy ? 'Отправляем…' : 'Отправить ссылку'}
                </button>
              </form>
            </>
          )}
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
      </div>
    </Screen>
  );
}
