import './Skeleton.css';

/**
 * Accessible loading placeholder block.
 * @param {object} props
 * @param {string} [props.height='80px']
 */
export function Skeleton({ height = '80px', className = '' }) {
  return (
    <div
      className={`ui-skeleton ${className}`.trim()}
      style={{ height }}
      role="status"
      aria-busy="true"
      aria-label="Loading"
    />
  );
}
