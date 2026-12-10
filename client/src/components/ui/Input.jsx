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
      <label className="text-sm font-semibold text-[#1C1917]" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className={`min-h-[48px] rounded-xl border bg-[#FFFFFF] px-3.5 py-2 text-base text-[#1C1917] transition-colors focus:border-[#14532D] ${
          error ? 'border-[#C2371B]' : 'border-[#dce3d8]'
        }`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="m-0 text-sm font-medium text-[#C2371B]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
