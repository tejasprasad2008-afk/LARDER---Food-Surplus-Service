/**
 * Accessible pill button wrapper with >= 44px touch target.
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
    primary: 'bg-[#2e5bff] text-[#fcfcfd] hover:bg-[#1e46d8] border-transparent',
    secondary: 'bg-[#f7f6f6] text-[#201f20] hover:bg-[#ebebea] border-[#e0e0df]',
    danger: 'bg-red-700 text-[#fcfcfd] hover:bg-red-800 border-transparent',
  };

  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-6 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
        variantClasses[variant] || variantClasses.primary
      } ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
