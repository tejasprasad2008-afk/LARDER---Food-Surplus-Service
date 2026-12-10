/**
 * Clean surface container card with rounded corners and soft sage border.
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {string} [props.className='']
 */
export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-[#dce3d8] bg-[#FFFFFF] p-6 shadow-[0_2px_8px_rgba(28,25,23,0.05)] ${className}`.trim()}
    >
      {children}
    </div>
  );
}
