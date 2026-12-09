import { useId, useState } from 'react';
import { EyeIcon, EyeOffIcon, LockIcon } from './Icons';

interface PasswordFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder?: string;
  error?: string | null;
  hint?: string;
  disabled?: boolean;
  name?: string;
  showLock?: boolean;
}

export function PasswordField({
  label = 'Пароль',
  value,
  onChange,
  autoComplete = 'current-password',
  placeholder = 'Введите пароль',
  error,
  hint,
  disabled,
  name = 'password',
  showLock = true,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const id = useId();

  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        {showLock ? (
          <span className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2 text-ink/60">
            <LockIcon className="h-[18px] w-[18px]" />
          </span>
        ) : null}
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          disabled={disabled}
          className={`field ${showLock ? 'pl-11' : ''} pr-12 ${error ? 'field-error' : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ink/75 transition hover:bg-white/45 hover:text-ink active:scale-95"
          aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
          title={visible ? 'Скрыть пароль' : 'Показать пароль'}
          tabIndex={-1}
        >
          {visible ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] font-medium text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[12.5px] text-ink/75">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
