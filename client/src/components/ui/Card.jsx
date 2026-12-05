import './Card.css';

/**
 * Surface container card using design tokens.
 * @param {object} props
 * @param {React.ReactNode} props.children
 */
export function Card({ children, className = '', ...rest }) {
  return (
    <div className={`ui-card ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
