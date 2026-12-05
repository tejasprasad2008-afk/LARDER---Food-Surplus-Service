import { useId } from 'react';
import './Select.css';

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
    <div className={`ui-field ${className}`.trim()}>
      <label className="ui-label" htmlFor={selectId}>
        {label}
      </label>
      <select
        id={selectId}
        className={`ui-select ${error ? 'ui-input--invalid' : ''}`.trim()}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <p id={errorId} className="ui-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
