/**
 * Accessible pill button wrapper with >= 52px height and 17px semibold label.
 * @param {object} props
 * @param {'primary' | 'leaf' | 'secondary' | 'danger'} [props.variant='primary']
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
    primary: 'bg-[#F2A10B] text-[#1C1917] hover:bg-[#d98e07] border-transparent',
    leaf: 'bg-[#14532D] text-[#FFFFFF] hover:bg-[#0f3f22] border-transparent',
    secondary: 'bg-[#FFFFFF] text-[#1C1917] hover:bg-[#F3F6F1] border-[#dce3d8]',
    danger: 'bg-[#C2371B] text-[#FFFFFF] hover:bg-[#a12b14] border-transparent',
  };

  return (
    <button
      type={type}
      className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border px-6 py-3 text-[17px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
        variantClasses[variant] || variantClasses.primary
      } ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
