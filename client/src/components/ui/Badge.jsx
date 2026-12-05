import './Badge.css';

/**
 * Status/label badge. Always renders text (never conveys meaning by colour alone).
 * @param {object} props
 * @param {'neutral' | 'success' | 'warning' | 'danger'} [props.tone='neutral']
 * @param {React.ReactNode} props.children
 */
export function Badge({ tone = 'neutral', children, className = '' }) {
  return <span className={`ui-badge ui-badge--${tone} ${className}`.trim()}>{children}</span>;
}
