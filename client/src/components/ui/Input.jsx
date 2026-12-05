import { useId } from 'react';

/**
 * Accessible form input with required label, aria-invalid, and aria-describedby error text.
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.error]
 * @param {string} [props.id]
 */
export function Input({ label, error = '', id, className = '', ...rest }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className={`mb-4 flex flex-col gap-1.5 ${className}`.trim()}>
      <label className="text-sm font-semibold text-slate-800" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className={`min-h-11 rounded-xl border bg-white px-3.5 py-2 text-base text-slate-900 shadow-xs transition-colors focus:border-emerald-700 ${
          error ? 'border-red-600' : 'border-slate-300'
        }`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="m-0 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
