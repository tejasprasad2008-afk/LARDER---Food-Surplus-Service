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
      <label className="text-sm font-semibold text-[#1C1917]" htmlFor={selectId}>
        {label}
      </label>
      <select
        id={selectId}
        className={`min-h-[48px] rounded-xl border bg-[#FFFFFF] px-3.5 py-2 text-base text-[#1C1917] focus:border-[#14532D] ${
          error ? 'border-[#C2371B]' : 'border-[#dce3d8]'
        }`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <p id={errorId} className="m-0 text-sm font-medium text-[#C2371B]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
