import type { ReactNode } from 'react';

export function Backdrop() {
  return (
    <div className="app-backdrop" aria-hidden="true">
      <span className="blob-1" />
      <span className="blob-2" />
      <span className="blob-3" />
      <span className="grain" />
    </div>
  );
}

export function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dimensions = size === 'lg' ? 'h-16 w-16 text-3xl' : size === 'sm' ? 'h-10 w-10 text-lg' : 'h-12 w-12 text-2xl';
  return (
    <span
      className={`relative flex ${dimensions} shrink-0 items-center justify-center rounded-[26%] border border-white/70 bg-gradient-to-br from-white/95 via-white/80 to-brand-100/80 font-semibold text-brand-700 shadow-[0_14px_28px_-16px_rgba(8,34,92,0.75),inset_0_1px_0_rgba(255,255,255,0.9)]`}
      aria-hidden="true"
    >
      <span className="translate-y-[-1px] tracking-tight">А</span>
      <span className="absolute inset-x-[18%] bottom-[16%] h-[2px] rounded-full bg-gradient-to-r from-brand-400/0 via-brand-500/70 to-brand-400/0" />
    </span>
  );
}

export function BrandHeader({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Logo size={compact ? 'sm' : 'md'} />
      <div className="leading-tight">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-ink/80 sm:text-[11px]">
          Компьютерная азбука
        </p>
        <p className={`${compact ? 'text-base' : 'text-lg'} font-semibold tracking-tight text-ink`}>Итоги</p>
      </div>
    </div>
  );
}

interface ScreenProps {
  children: ReactNode;
  className?: string;
  wide?: boolean;
}

export function Screen({ children, className = '', wide = false }: ScreenProps) {
  return (
    <main
      className={`relative mx-auto w-full ${wide ? 'max-w-4xl' : 'max-w-3xl'} px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-[calc(1.1rem+env(safe-area-inset-top))] sm:px-6 sm:pt-8 ${className}`}
    >
      {children}
    </main>
  );
}

interface PageTitleProps {
  eyebrow?: string;
  title: string;
  description?: string;
  back?: ReactNode;
  actions?: ReactNode;
}

export function PageTitle({ eyebrow, title, description, back, actions }: PageTitleProps) {
  return (
    <header className="mb-5 animate-fade-up sm:mb-7">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">{back}</div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      <div>
        {eyebrow ? (
          <p className="caption-glass mb-2 text-[11px] font-semibold uppercase tracking-[0.22em]">{eyebrow}</p>
        ) : null}
        <h1 className="text-[30px] font-semibold leading-tight tracking-tight text-white drop-shadow-[0_3px_14px_rgba(8,34,92,0.5)] sm:text-[38px]">
          {title}
        </h1>
        {description ? <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-white drop-shadow-[0_1px_8px_rgba(8,34,92,0.45)]">{description}</p> : null}
      </div>
    </header>
  );
}

export function BackLink({ label = 'Назад', onClick }: { label?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="btn btn-ghost h-11 px-3.5 text-sm font-semibold">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
        <path d="M15 5 8 12l7 7" />
      </svg>
      {label}
    </button>
  );
}
