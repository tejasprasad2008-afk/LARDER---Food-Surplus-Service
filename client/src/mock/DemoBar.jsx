import { setDemoRole } from './session.js';
import { resetMockData } from './mockApi.js';

/** Strip that labels demo mode and switches between the two sides of the flow. */
export function DemoBar({ auth }) {
  const role = auth.profile?.role;

  // Full page load: a soft navigation would let the route guard redirect first.
  const switchTo = (nextRole) => {
    setDemoRole(nextRole);
    window.location.assign(nextRole === 'business' ? '/dashboard?tab=inbox' : '/reservations');
  };

  const reset = () => {
    resetMockData();
    localStorage.removeItem('larder_cart');
    window.location.assign('/');
  };

  const buttonClass = 'min-h-[36px] rounded-full border border-[#1C1917]/40 px-3 font-semibold';

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-2 bg-[#fef5e4] px-4 py-1.5 text-sm text-[#1C1917]"
      role="region"
      aria-label="Demo mode controls"
    >
      <strong>Demo data</strong>
      <button
        type="button"
        className={buttonClass}
        onClick={() => switchTo(role === 'business' ? 'customer' : 'business')}
      >
        View as {role === 'business' ? 'customer' : 'kitchen'}
      </button>
      <button type="button" className={buttonClass} onClick={reset}>
        Reset demo
      </button>
    </div>
  );
}
