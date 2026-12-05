/**
 * Flat surface container card with 8px corners and #f7f6f6 ground.
 * @param {object} props
 * @param {React.ReactNode} props.children
 */
export function Card({ children, className = '', ...rest }) {
  return (
    <div
      className={`rounded-lg border border-[#e0e0df] bg-[#f7f6f6] p-6 ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );
}
