/**
 * Elevated surface container card with soft border and shadow.
 * @param {object} props
 * @param {React.ReactNode} props.children
 */
export function Card({ children, className = '', ...rest }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
