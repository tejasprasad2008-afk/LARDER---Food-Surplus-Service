import { useId } from 'react';

/**
 * Accessible select dropdown with label and optional error text.
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.error]
 * @param {React.ReactNode} props.children
 */
export function Select({ label, error = '', id, className = '', children, ...rest }) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className={`mb-4 flex flex-col gap-1.5 ${className}`.trim()}>
      <label className="text-sm font-semibold text-slate-800" htmlFor={selectId}>
        {label}
      </label>
      <select
        id={selectId}
        className={`min-h-11 rounded-xl border bg-white px-3.5 py-2 text-base text-slate-900 shadow-xs ${
          error ? 'border-red-600' : 'border-slate-300'
        }`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <p id={errorId} className="m-0 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
