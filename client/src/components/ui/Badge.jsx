/**
 * Status/label badge. Always renders text (never conveys meaning by colour alone).
 * @param {object} props
 * @param {'neutral' | 'success' | 'warning' | 'danger'} [props.tone='neutral']
 * @param {React.ReactNode} props.children
 */
export function Badge({ tone = 'neutral', children, className = '' }) {
  const toneClasses = {
    neutral: 'bg-slate-100 text-slate-800 border-slate-300',
    success: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    warning: 'bg-amber-50 text-amber-900 border-amber-300',
    danger: 'bg-red-50 text-red-900 border-red-300',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
        toneClasses[tone] || toneClasses.neutral
      } ${className}`.trim()}
    >
      {children}
    </span>
  );
}
