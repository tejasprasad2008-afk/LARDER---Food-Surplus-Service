import './Button.css';

/**
 * Accessible button wrapper with >= 44px touch target.
 * @param {object} props
 * @param {'primary' | 'secondary'} [props.variant='primary']
 * @param {'button' | 'submit' | 'reset'} [props.type='button']
 * @param {React.ReactNode} props.children
 */
export function Button({
  variant = 'primary',
  type = 'button',
  children,
  className = '',
  ...rest
}) {
  return (
    <button type={type} className={`ui-btn ui-btn--${variant} ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}
