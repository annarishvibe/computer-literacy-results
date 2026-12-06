import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StatisticsProvider } from './context/StatisticsContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { isSupabaseConfigured } from './lib/supabase';
import { Backdrop, Logo, Screen } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { AuthConfirmPage } from './pages/AuthConfirmPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { HomePage } from './pages/HomePage';
import { EntryFormPage } from './pages/EntryFormPage';
import { ArchivePage } from './pages/ArchivePage';
import { YearPage } from './pages/YearPage';
import { PrintPage } from './pages/PrintPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SetupRequiredPage } from './pages/SetupRequiredPage';
import { MailIcon, SpinnerIcon } from './components/Icons';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function LoadingSplash() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 text-white">
      <Logo size="lg" />
      <div className="flex items-center gap-2 text-[13px] font-medium text-white/80">
        <SpinnerIcon className="h-4 w-4" />
        Загружаем приложение…
      </div>
    </div>
  );
}

function RequireAuth() {
  const { session, loading, emailConfirmed } = useAuth();
  if (loading) return <LoadingSplash />;
  if (!session) return <Navigate to="/login" replace />;
  if (!emailConfirmed) return <ConfirmEmailGate />;
  return <Outlet />;
}

function ConfirmEmailGate() {
  const { user, resendConfirmation, signOut } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function resend() {
    if (!user?.email) return;
    setBusy(true);
    try {
      await resendConfirmation(user.email);
      toast.success('Письмо с подтверждением отправлено');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Не удалось отправить письмо.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-md flex-col justify-center py-6">
        <div className="glass glass-strong rounded-[32px] p-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600/85 text-white">
            <MailIcon className="h-7 w-7" />
          </div>
          <h1 className="text-[22px] font-semibold tracking-tight text-ink">Подтвердите почту</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-ink/70">
            Доступ к приложению откроется после перехода по ссылке из письма, отправленного на{' '}
            <span className="font-semibold">{user?.email}</span>.
          </p>
          <button type="button" onClick={resend} disabled={busy} className="btn btn-primary mt-4 h-[52px] w-full text-[15px]">
            {busy ? <SpinnerIcon /> : <MailIcon className="h-5 w-5" />}
            Отправить письмо снова
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="btn btn-ghost mt-2.5 h-[52px] w-full text-[15px]"
          >
            Выйти из аккаунта
          </button>
        </div>
      </div>
    </Screen>
  );
}

function AppRoutes() {
  const { session, loading, recoveryMode } = useAuth();

  if (loading) return <LoadingSplash />;

  if (recoveryMode) {
    return (
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="*" element={<Navigate to="/reset-password" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={session ? <Navigate to="/" replace /> : <AuthPage />} />
      <Route
        path="/forgot-password"
        element={session ? <Navigate to="/" replace /> : <ForgotPasswordPage />}
      />
      <Route path="/reset-password" element={session ? <ResetPasswordPage /> : <Navigate to="/login" replace />} />
      <Route path="/auth/confirm" element={<AuthConfirmPage />} />

      <Route element={<RequireAuth />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/add" element={<EntryFormPage />} />
        <Route path="/edit/:id" element={<EntryFormPage />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="/archive/:year" element={<YearPage />} />
        <Route path="/print" element={<PrintPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  if (!isSupabaseConfigured) {
    return (
      <>
        <Backdrop />
        <SetupRequiredPage />
      </>
    );
  }

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <StatisticsProvider>
            <Backdrop />
            <ScrollToTop />
            <AppRoutes />
          </StatisticsProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
