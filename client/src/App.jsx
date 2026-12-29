import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import {
  ChevronDown,
  Home,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  ShoppingBag,
  Store,
  User,
} from 'lucide-react';
import { STRINGS } from './constants/strings.js';
import { Skeleton } from './components/ui/Skeleton.jsx';
import { useAuth } from './features/auth/useAuth.js';
import { clearCart, useCart } from './features/cart/cartStore.js';
import { MOCK } from './mock/isMock.js';
import { LandingPage } from './features/landing/LandingPage.jsx';

const CustomerHomePage = lazy(() =>
  import('./features/customer/CustomerHomePage.jsx').then((m) => ({
    default: m.CustomerHomePage,
  }))
);
const BrowsePage = lazy(() =>
  import('./features/customer/BrowsePage.jsx').then((m) => ({ default: m.BrowsePage }))
);
const LocationPage = lazy(() =>
  import('./features/customer/LocationPage.jsx').then((m) => ({ default: m.LocationPage }))
);
const AuthPage = lazy(() =>
  import('./features/auth/AuthPage.jsx').then((m) => ({ default: m.AuthPage }))
);
const AccountPage = lazy(() =>
  import('./features/auth/AccountPage.jsx').then((m) => ({ default: m.AccountPage }))
);
const BusinessDashboardPage = lazy(() =>
  import('./features/business/BusinessDashboardPage.jsx').then((m) => ({
    default: m.BusinessDashboardPage,
  }))
);
const ListingDetailPage = lazy(() =>
  import('./features/customer/ListingDetailPage.jsx').then((m) => ({
    default: m.ListingDetailPage,
  }))
);
const MyReservationsPage = lazy(() =>
  import('./features/customer/MyReservationsPage.jsx').then((m) => ({
    default: m.MyReservationsPage,
  }))
);
const CartPage = lazy(() =>
  import('./features/cart/CartPage.jsx').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('./features/cart/CheckoutPage.jsx').then((m) => ({ default: m.CheckoutPage }))
);
const ConfirmationPage = lazy(() =>
  import('./features/cart/ConfirmationPage.jsx').then((m) => ({ default: m.ConfirmationPage }))
);
const DemoBar = MOCK
  ? lazy(() => import('./mock/DemoBar.jsx').then((m) => ({ default: m.DemoBar })))
  : null;
const LegalPage = lazy(() =>
  import('./features/legal/LegalPages.jsx').then((m) => ({ default: m.LegalPage }))
);
const LarderCatMascot = lazy(() =>
  import('./components/LarderCatMascot.jsx').then((m) => ({ default: m.LarderCatMascot }))
);

/**
 * Original bold storage-jar-and-leaf SVG mark + Larder wordmark (~44px tall).
 * @param {object} props
 * @param {boolean} props.light - True when rendered over the dark hero background.
 */
function LarderLogo({ light = false }) {
  const strokeColor = light ? '#FFFFFF' : '#14532D';
  const textColor = light ? '#FFFFFF' : '#1C1917';
  return (
    <span className="inline-flex h-[44px] items-center gap-2.5">
      <svg
        width="38"
        height="44"
        viewBox="0 0 40 44"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="11" y="4" width="18" height="5" rx="2" fill="#F2A10B" />
        <path
          d="M8 12h24a4 4 0 0 1 4 4v20a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V16a4 4 0 0 1 4-4Z"
          stroke={strokeColor}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M14 31c0-6.5 5.5-11 12.5-11 0 6.5-5.5 11-12.5 11Z" fill="#F2A10B" />
      </svg>
      <span className="font-display text-2xl font-bold tracking-tight" style={{ color: textColor }}>
        {STRINGS.appName}
      </span>
    </span>
  );
}

/**
 * Page container for non-hero routes.
 */
function SubpageContainer({ children }) {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 py-8 pb-24 md:px-10 md:py-14 md:pb-20">
      {children}
    </div>
  );
}

/**
 * Auth route wrapper that redirects to /home or /dashboard after sign-in.
 */
function AuthRoute({ auth }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const handleSuccess = async () => {
    const prof = await auth.refreshProfile();
    const next = params.get('next');
    // Only same-app paths, so a crafted link cannot send people elsewhere.
    const safeNext = next && /^\/(?![/\\])/.test(next) ? next : null;
    const home = prof?.role === 'business' ? '/dashboard' : '/home';
    navigate(prof?.role === 'business' ? home : safeNext || home, { replace: true });
  };
  return <AuthPage onSuccess={handleSuccess} />;
}

/**
 * Protects private routes by authentication and optional role.
 */
function ProtectedRoute({ auth, requiredRole, children }) {
  const { pathname } = useLocation();
  if (auth.loading) {
    return (
      <SubpageContainer>
        <Skeleton height="280px" />
      </SubpageContainer>
    );
  }
  if (!auth.user) {
    return <Navigate to={`/auth?next=${encodeURIComponent(pathname)}`} replace />;
  }
  const role = auth.profile?.role || 'customer';
  if (requiredRole && role !== requiredRole) {
    return <Navigate to={role === 'business' ? '/dashboard' : '/home'} replace />;
  }
  return children;
}

/**
 * Root index route: skeleton while loading, role home when signed in, landing when signed out.
 */
function RootRoute({ auth }) {
  if (auth.loading) {
    return (
      <div className="min-h-[100svh] bg-[#F3F6F1] p-6 pt-28 md:p-10 md:pt-32">
        <div className="mx-auto max-w-[1280px] space-y-6">
          <Skeleton height="420px" />
          <div className="grid gap-6 md:grid-cols-3">
            <Skeleton height="220px" />
            <Skeleton height="220px" />
            <Skeleton height="220px" />
          </div>
        </div>
      </div>
    );
  }
  if (auth.user) {
    const role = auth.profile?.role || 'customer';
    return <Navigate to={role === 'business' ? '/dashboard' : '/home'} replace />;
  }
  return <LandingPage />;
}

/**
 * Avatar dropdown menu for signed-in users.
 */
function AvatarMenu({ auth, transparentHeader }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const initials = (auth.profile?.display_name || auth.user?.email || 'U')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    setOpen(false);
    await auth.signOut();
    clearCart();
    navigate('/', { replace: true });
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex min-h-[48px] items-center gap-2 rounded-full border px-3 py-1.5 text-[17px] font-semibold transition-colors ${
          transparentHeader
            ? 'border-[#FFFFFF]/55 bg-[#1C1917]/55 text-[#FFFFFF] backdrop-blur-md hover:bg-[#1C1917]/80'
            : 'border-[#dce3d8] bg-[#F3F6F1] text-[#1C1917] hover:bg-[#e7ede4]'
        }`}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#14532D] text-sm font-bold text-[#FFFFFF]">
          {initials}
        </span>
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-52 rounded-2xl border border-[#dce3d8] bg-[#FFFFFF] p-2 shadow-lg"
        >
          <Link
            role="menuitem"
            to="/account"
            onClick={() => setOpen(false)}
            className="flex min-h-[48px] items-center gap-2.5 rounded-xl px-4 text-base font-medium text-[#1C1917] no-underline hover:bg-[#F3F6F1]"
          >
            <User className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
            Account
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            className="flex min-h-[48px] w-full items-center gap-2.5 rounded-xl px-4 text-left text-base font-medium text-[#C2371B] hover:bg-[#fdece8]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Inner router shell handling transparent-over-hero vs solid scrolled header,
 * role-specific navigation, and mobile bottom tabs.
 */
function AppShell({ auth }) {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);

  const isLanding = pathname === '/' && !auth.user && !auth.loading;
  const transparentHeader = isLanding && !scrolled;
  const role = auth.profile?.role || 'customer';
  const cartCount = useCart().reduce((sum, i) => sum + i.quantity, 0);

  // New page starts at the top instead of inheriting the last scroll position.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinkClass = `inline-flex min-h-[48px] items-center text-[17px] font-medium no-underline transition-colors ${
    transparentHeader
      ? 'text-[#FFFFFF] hover:text-[#F2A10B]'
      : 'text-[#1C1917] hover:text-[#14532D]'
  }`;

  return (
    <div id="top" className="flex min-h-screen flex-col bg-[#FFFFFF] text-[#1C1917]">
      <a className="skip-link" href="#main-content">
        {STRINGS.skipToMain}
      </a>

      {/* Header: 68px phone / 88px desktop, transparent over hero, solid white on scroll */}
      <header
        className={`z-40 w-full transition-all duration-200 ${
          isLanding ? 'fixed inset-x-0 top-0' : 'sticky top-0'
        } ${
          transparentHeader
            ? 'bg-gradient-to-b from-[#1C1917]/75 to-transparent text-[#FFFFFF]'
            : 'bg-[#FFFFFF] text-[#1C1917] shadow-[0_4px_20px_rgba(28,25,23,0.08)]'
        }`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-4 px-5 md:h-[88px] md:px-10">
          <Link
            to={auth.user ? (role === 'business' ? '/dashboard' : '/home') : '/'}
            className="no-underline"
          >
            <LarderLogo light={transparentHeader} />
          </Link>

          {/* Desktop role-specific navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
            {!auth.user ? (
              <Link className={navLinkClass} to="/browse">
                Browse deals
              </Link>
            ) : role === 'business' ? (
              <>
                <Link className={navLinkClass} to="/dashboard">
                  Dashboard
                </Link>
                <Link className={navLinkClass} to="/dashboard?tab=create">
                  List surplus
                </Link>
                <Link className={navLinkClass} to="/dashboard?tab=inbox">
                  Orders
                </Link>
              </>
            ) : (
              <>
                <Link className={navLinkClass} to="/home">
                  Home
                </Link>
                <Link className={navLinkClass} to="/browse">
                  Browse
                </Link>
                <Link className={navLinkClass} to="/reservations">
                  My orders
                </Link>
              </>
            )}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            {!auth.user || role === 'customer' ? (
              <Link
                to="/cart"
                aria-label={`Bag, ${cartCount} items`}
                className={`relative inline-flex min-h-[48px] min-w-[48px] items-center justify-center ${navLinkClass}`}
              >
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                {cartCount > 0 ? (
                  <span className="absolute top-1 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F2A10B] px-1 text-xs font-bold text-[#1C1917]">
                    {cartCount}
                  </span>
                ) : null}
              </Link>
            ) : null}
            {auth.user ? (
              <AvatarMenu auth={auth} transparentHeader={transparentHeader} />
            ) : (
              <>
                <Link
                  to="/auth"
                  className={`inline-flex min-h-[48px] items-center rounded-full border px-5 text-[17px] font-semibold no-underline transition-colors ${
                    transparentHeader
                      ? 'border-[#FFFFFF]/70 bg-[#1C1917]/45 text-[#FFFFFF] backdrop-blur-md hover:bg-[#FFFFFF] hover:text-[#1C1917]'
                      : 'border-[#dce3d8] bg-[#FFFFFF] text-[#1C1917] hover:bg-[#F3F6F1]'
                  }`}
                >
                  Sign in
                </Link>
                <Link
                  to="/auth?role=business"
                  className="hidden min-h-[48px] items-center rounded-full bg-[#F2A10B] px-5 text-[17px] font-semibold text-[#1C1917] no-underline transition-colors hover:bg-[#d98e07] sm:inline-flex"
                >
                  List your kitchen
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="w-full flex-1" tabIndex={-1}>
        {DemoBar && !isLanding ? (
          <Suspense fallback={null}>
            <DemoBar auth={auth} />
          </Suspense>
        ) : null}
        <Suspense
          fallback={
            <SubpageContainer>
              <Skeleton height="280px" />
            </SubpageContainer>
          }
        >
          <Routes>
            <Route path="/" element={<RootRoute auth={auth} />} />
            <Route
              path="/home"
              element={
                <ProtectedRoute auth={auth} requiredRole="customer">
                  <SubpageContainer>
                    <CustomerHomePage auth={auth} />
                  </SubpageContainer>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute auth={auth} requiredRole="business">
                  <SubpageContainer>
                    <BusinessDashboardPage auth={auth} />
                  </SubpageContainer>
                </ProtectedRoute>
              }
            />
            <Route path="/business" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/location"
              element={
                <SubpageContainer>
                  <LocationPage />
                </SubpageContainer>
              }
            />
            <Route
              path="/browse"
              element={
                <SubpageContainer>
                  <BrowsePage />
                </SubpageContainer>
              }
            />
            <Route
              path="/listings/:id"
              element={
                <SubpageContainer>
                  <ListingDetailPage auth={auth} />
                </SubpageContainer>
              }
            />
            <Route
              path="/reservations"
              element={
                <ProtectedRoute auth={auth} requiredRole="customer">
                  <SubpageContainer>
                    <MyReservationsPage auth={auth} />
                  </SubpageContainer>
                </ProtectedRoute>
              }
            />
            <Route
              path="/cart"
              element={
                <SubpageContainer>
                  <CartPage />
                </SubpageContainer>
              }
            />
            <Route
              path="/checkout"
              element={
                <ProtectedRoute auth={auth} requiredRole="customer">
                  <SubpageContainer>
                    <CheckoutPage auth={auth} />
                  </SubpageContainer>
                </ProtectedRoute>
              }
            />
            <Route
              path="/confirmation"
              element={
                <ProtectedRoute auth={auth} requiredRole="customer">
                  <SubpageContainer>
                    <ConfirmationPage auth={auth} />
                  </SubpageContainer>
                </ProtectedRoute>
              }
            />
            <Route
              path="/auth"
              element={
                <SubpageContainer>
                  <AuthRoute auth={auth} />
                </SubpageContainer>
              }
            />
            <Route
              path="/account"
              element={
                <ProtectedRoute auth={auth}>
                  <SubpageContainer>
                    <AccountPage auth={auth} />
                  </SubpageContainer>
                </ProtectedRoute>
              }
            />
            <Route
              path="/legal/privacy"
              element={
                <SubpageContainer>
                  <LegalPage docKey="privacy" />
                </SubpageContainer>
              }
            />
            <Route
              path="/legal/terms"
              element={
                <SubpageContainer>
                  <LegalPage docKey="terms" />
                </SubpageContainer>
              }
            />
            <Route
              path="/legal/refunds"
              element={
                <SubpageContainer>
                  <LegalPage docKey="refunds" />
                </SubpageContainer>
              }
            />
            <Route
              path="/legal/grievance"
              element={
                <SubpageContainer>
                  <LegalPage docKey="grievance" />
                </SubpageContainer>
              }
            />
          </Routes>
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="bg-[#1C1917] px-6 pt-14 pb-24 text-[#d6d3d1] md:px-10 md:pb-14">
        <div className="mx-auto max-w-[1280px] space-y-12">
          <div className="grid gap-10 sm:grid-cols-3">
            <div>
              <h2 className="mb-4 text-base font-bold text-[#FFFFFF]">Explore</h2>
              <ul className="m-0 list-none space-y-2.5 p-0 text-base">
                <li>
                  <Link className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]" to="/browse">
                    Browse surplus deals
                  </Link>
                </li>
                <li>
                  <Link className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]" to="/location">
                    Choose area
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]"
                    to="/reservations"
                  >
                    My orders
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="mb-4 text-base font-bold text-[#FFFFFF]">For kitchens</h2>
              <ul className="m-0 list-none space-y-2.5 p-0 text-base">
                <li>
                  <Link
                    className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]"
                    to="/auth?role=business"
                  >
                    List your kitchen
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]"
                    to="/dashboard"
                  >
                    Kitchen dashboard
                  </Link>
                </li>
                <li>
                  <a className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]" href="/#contact">
                    Partner support
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="mb-4 text-base font-bold text-[#FFFFFF]">Legal &amp; compliance</h2>
              <ul className="m-0 list-none space-y-2.5 p-0 text-base">
                <li>
                  <Link
                    className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]"
                    to="/legal/privacy"
                  >
                    Privacy notice
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]"
                    to="/legal/terms"
                  >
                    Terms of use
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]"
                    to="/legal/refunds"
                  >
                    Refund &amp; cancellation
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-[#d6d3d1] no-underline hover:text-[#F2A10B]"
                    to="/legal/grievance"
                  >
                    Grievance contact
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#44403c] pt-8 text-sm text-[#d6d3d1]">
            <LarderLogo light />
            <span>
              © {new Date().getFullYear()} {STRINGS.footerNote}
            </span>
          </div>
        </div>
      </footer>

      {/* Mobile role-specific bottom tab bar */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-30 flex min-h-[60px] items-center justify-around border-t border-[#dce3d8] bg-[#FFFFFF]/95 px-2 backdrop-blur-md md:hidden"
        aria-label="Mobile quick navigation"
      >
        {auth.user && role === 'business' ? (
          <>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/dashboard"
            >
              <LayoutDashboard className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Dashboard
            </Link>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/dashboard?tab=create"
            >
              <PlusCircle className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              List
            </Link>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/dashboard?tab=inbox"
            >
              <Store className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Orders
            </Link>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/account"
            >
              <User className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Account
            </Link>
          </>
        ) : auth.user ? (
          <>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/home"
            >
              <Home className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Home
            </Link>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/browse"
            >
              <ShoppingBag className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Browse
            </Link>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/reservations"
            >
              <Store className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Orders
            </Link>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/account"
            >
              <User className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Account
            </Link>
          </>
        ) : (
          <>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/"
            >
              <Home className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Home
            </Link>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/browse"
            >
              <ShoppingBag className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Browse
            </Link>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/auth?role=business"
            >
              <Store className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Kitchens
            </Link>
            <Link
              className="flex min-h-[48px] flex-col items-center justify-center px-3 text-sm font-medium text-[#1C1917] no-underline"
              to="/auth"
            >
              <User className="h-5 w-5 text-[#14532D]" aria-hidden="true" />
              Sign in
            </Link>
          </>
        )}
      </nav>

      <Suspense fallback={null}>
        <LarderCatMascot />
      </Suspense>
    </div>
  );
}

/**
 * Root application component.
 */
export function App() {
  const auth = useAuth();

  return (
    <BrowserRouter>
      <AppShell auth={auth} />
    </BrowserRouter>
  );
}

export default App;
