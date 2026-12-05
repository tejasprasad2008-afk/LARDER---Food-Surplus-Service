/**
 * Accessible button wrapper with >= 44px touch target and Tailwind styling.
 * @param {object} props
 * @param {'primary' | 'secondary' | 'danger'} [props.variant='primary']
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
  const variantClasses = {
    primary: 'bg-emerald-700 text-white hover:bg-emerald-800 border-transparent shadow-sm',
    secondary: 'bg-white text-slate-900 hover:bg-slate-50 border-slate-300 shadow-xs',
    danger: 'bg-red-700 text-white hover:bg-red-800 border-transparent shadow-sm',
  };

  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
        variantClasses[variant] || variantClasses.primary
      } ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
