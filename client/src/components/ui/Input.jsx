import { useId } from 'react';
import './Input.css';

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
    <div className={`ui-field ${className}`.trim()}>
      <label className="ui-label" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className={`ui-input ${error ? 'ui-input--invalid' : ''}`.trim()}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="ui-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
