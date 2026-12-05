/**
 * Accessible loading placeholder block.
 * @param {object} props
 * @param {string} [props.height='80px']
 */
export function Skeleton({ height = '80px', className = '' }) {
  return (
    <div
      className={`w-full animate-pulse rounded-2xl bg-slate-200 ${className}`.trim()}
      style={{ height }}
      role="status"
      aria-busy="true"
      aria-label="Loading"
    />
  );
}
