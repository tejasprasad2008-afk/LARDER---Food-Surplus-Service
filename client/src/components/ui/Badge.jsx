/**
 * Status/label badge. Always renders text (never conveys meaning by colour alone).
 * Minimum 14px text for WCAG readability.
 * @param {object} props
 * @param {'neutral' | 'success' | 'warning' | 'danger'} [props.tone='neutral']
 * @param {React.ReactNode} props.children
 */
export function Badge({ tone = 'neutral', children, className = '' }) {
  const toneClasses = {
    neutral: 'bg-[#F3F6F1] text-[#1C1917] border-[#dce3d8]',
    success: 'bg-[#e8f3eb] text-[#14532D] border-[#b7d6c0]',
    warning: 'bg-[#fef5e4] text-[#7c4d03] border-[#f2c879]',
    danger: 'bg-[#fdece8] text-[#C2371B] border-[#f2b8ad]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${
        toneClasses[tone] || toneClasses.neutral
      } ${className}`.trim()}
    >
      {children}
    </span>
  );
}
