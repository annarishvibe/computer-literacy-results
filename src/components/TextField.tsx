import { useId, type ReactNode } from 'react';

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'number' | 'date' | 'tel';
  placeholder?: string;
  autoComplete?: string;
  inputMode?: 'text' | 'email' | 'numeric' | 'decimal';
  icon?: ReactNode;
  suffix?: ReactNode;
  error?: string | null;
  hint?: string;
  disabled?: boolean;
  min?: number | string;
  max?: number | string;
  step?: number;
  name?: string;
  required?: boolean;
  onBlur?: () => void;
}

export function TextField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  autoComplete,
  inputMode,
  icon,
  suffix,
  error,
  hint,
  disabled,
  min,
  max,
  step,
  name,
  required,
  onBlur,
}: TextFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
        {required ? <span className="ml-1 text-red-700/80">*</span> : null}
      </label>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2 text-ink/40">{icon}</span>
        ) : null}
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          className={`field ${icon ? 'pl-11' : ''} ${suffix ? 'pr-12' : ''} ${error ? 'field-error' : ''} ${
            type === 'date' ? 'min-h-[50px]' : ''
          }`}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
        {suffix ? <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-ink/45">{suffix}</span> : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] font-medium text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[12.5px] text-ink/55">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
