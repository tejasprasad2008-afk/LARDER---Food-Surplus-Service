import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

/**
 * Accessible status notification using role="status".
 * @param {object} props
 * @param {'info' | 'success' | 'error'} [props.tone='info']
 * @param {React.ReactNode} props.children
 */
export function Toast({ tone = 'info', children }) {
  if (!children) return null;

  const styles = {
    info: 'border-slate-300 bg-slate-50 text-slate-900',
    success: 'border-emerald-300 bg-emerald-50 text-emerald-950',
    error: 'border-red-300 bg-red-50 text-red-900',
  };
  const Icon = tone === 'error' ? AlertCircle : tone === 'success' ? CheckCircle2 : Info;

  return (
    <div
      role="status"
      className={`mb-4 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
        styles[tone] || styles.info
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
