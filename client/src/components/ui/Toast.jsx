import './Toast.css';

/**
 * Accessible status notification using role="status".
 * @param {object} props
 * @param {'info' | 'success' | 'error'} [props.tone='info']
 * @param {React.ReactNode} props.children
 */
export function Toast({ tone = 'info', children }) {
  if (!children) return null;
  return (
    <div role="status" className={`ui-toast ui-toast--${tone}`}>
      {children}
    </div>
  );
}
