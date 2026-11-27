import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <p className="field-error" id={id} role="alert">
      {message}
    </p>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  optional?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, optional, className, id, required, ...rest },
  ref,
) {
  const inputId = id || rest.name;
  const errorId = inputId ? `${inputId}-error` : undefined;
  return (
    <div>
      {label && (
        <label className="field-label" htmlFor={inputId}>
          {label}
          {!required && optional && <span className="ml-1 font-normal text-muted">({optional})</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={cn('field-input', error && 'border-danger focus:border-danger focus:ring-danger/20', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        required={required}
        {...rest}
      />
      {hint && !error && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      <FieldError message={error} id={errorId} />
    </div>
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  optional?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, optional, className, id, required, rows = 4, ...rest },
  ref,
) {
  const inputId = id || rest.name;
  const errorId = inputId ? `${inputId}-error` : undefined;
  return (
    <div>
      {label && (
        <label className="field-label" htmlFor={inputId}>
          {label}
          {!required && optional && <span className="ml-1 font-normal text-muted">({optional})</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={cn(
          'field-input resize-y leading-relaxed',
          error && 'border-danger focus:border-danger focus:ring-danger/20',
          className,
        )}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        required={required}
        {...rest}
      />
      {hint && !error && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      <FieldError message={error} id={errorId} />
    </div>
  );
});

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, options, placeholder, className, id, required, ...rest },
  ref,
) {
  const inputId = id || rest.name;
  const errorId = inputId ? `${inputId}-error` : undefined;
  return (
    <div>
      {label && (
        <label className="field-label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={inputId}
        className={cn('field-input appearance-none pr-9', error && 'border-danger', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        required={required}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint && !error && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      <FieldError message={error} id={errorId} />
    </div>
  );
});
