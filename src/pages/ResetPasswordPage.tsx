import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Logo, Screen } from '../components/Layout';
import { PasswordField } from '../components/PasswordField';
import { AlertIcon, CheckIcon, ShieldIcon, SpinnerIcon } from '../components/Icons';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { session, updatePassword } = useAuth();
  const toast = useToast();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const next: typeof errors = {};
    if (password.length < 6) next.password = 'Пароль должен содержать минимум 6 символов.';
    if (confirm !== password) next.confirm = 'Пароли не совпадают.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      await updatePassword(password);
      setDone(true);
      toast.success('Пароль обновлён');
      window.setTimeout(() => navigate('/', { replace: true }), 1400);
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Не удалось изменить пароль.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-[440px] flex-col justify-center py-6">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo size="lg" />
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-white/80">
            Компьютерная азбука
          </p>
        </div>

        <div className="glass glass-strong animate-fade-up rounded-[32px] p-6 shadow-lift sm:p-7">
          {!session ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 text-red-700">
                <AlertIcon className="h-7 w-7" />
              </div>
              <h1 className="text-[22px] font-semibold tracking-tight text-ink">Ссылка недействительна</h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink/70">
                Ссылка для восстановления пароля истекла или уже была использована. Запросите новую ссылку.
              </p>
              <Link to="/forgot-password" className="btn btn-primary mt-5 h-[54px] w-full text-[15px]">
                Запросить новую ссылку
              </Link>
            </div>
          ) : done ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/85 text-white shadow-lg shadow-emerald-800/25">
                <CheckIcon className="h-8 w-8" />
              </div>
              <h1 className="text-[23px] font-semibold tracking-tight text-ink">Пароль обновлён</h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink/70">Открываем главный экран…</p>
            </div>
          ) : (
            <>
              <h1 className="text-[24px] font-semibold tracking-tight text-ink">Новый пароль</h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink/65">
                Придумайте новый пароль для входа в аккаунт. Минимум 6 символов.
              </p>
              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <PasswordField
                  label="Новый пароль"
                  value={password}
                  onChange={setPassword}
                  autoComplete="new-password"
                  placeholder="Минимум 6 символов"
                  error={errors.password}
                />
                <PasswordField
                  label="Повторите пароль"
                  value={confirm}
                  onChange={setConfirm}
                  autoComplete="new-password"
                  placeholder="Повторите пароль"
                  error={errors.confirm}
                />
                {errors.form ? (
                  <div className="flex items-start gap-2 rounded-2xl bg-red-100/80 px-3.5 py-3 text-[13.5px] font-medium leading-snug text-red-800">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errors.form}</span>
                  </div>
                ) : null}
                <button type="submit" disabled={busy} className="btn btn-primary h-[56px] w-full text-[16px]">
                  {busy ? <SpinnerIcon /> : <CheckIcon className="h-5 w-5" />}
                  {busy ? 'Сохраняем…' : 'Сохранить пароль'}
                </button>
              </form>
              <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[12px] text-ink/50">
                <ShieldIcon className="h-3.5 w-3.5" />
                Пароль передаётся по защищённому соединению
              </p>
            </>
          )}
        </div>
      </div>
    </Screen>
  );
}
