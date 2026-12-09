import { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Home, MapPin, ShoppingBag, Store, User } from 'lucide-react';
import { STRINGS } from './constants/strings.js';
import { Skeleton } from './components/ui/Skeleton.jsx';
import { useAuth } from './features/auth/useAuth.js';
import { LandingPage } from './features/landing/LandingPage.jsx';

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
const LegalPage = lazy(() =>
  import('./features/legal/LegalPages.jsx').then((m) => ({ default: m.LegalPage }))
);

/**
 * Auth route wrapper that redirects to /location (or /business) after sign-in.
 */
function AuthRoute({ auth }) {
  const navigate = useNavigate();
  const handleSuccess = async () => {
    const prof = await auth.refreshProfile();
    navigate(prof?.role === 'business' ? '/business' : '/location');
  };
  return <AuthPage onSuccess={handleSuccess} />;
}

/**
 * Page container for subpages so only the landing page goes edge-to-edge full-bleed.
 */
function SubpageContainer({ children }) {
  return (
    <div className="mx-auto w-full max-w-[1360px] px-6 py-8 pb-24 md:px-10 md:py-12 md:pb-16">
      {children}
    </div>
  );
}

/**
 * Inner router shell that switches header styling between full-bleed landing and subpages.
 */
function AppShell({ auth }) {
  const { pathname } = useLocation();
  const isLanding = pathname === '/';

  return (
    <div id="top" className="flex min-h-screen flex-col bg-[#ffffff] text-[#201f20]">
      <a className="skip-link" href="#main-content">
        {STRINGS.skipToMain}
      </a>

      {/* Site header: transparent overlay on the full-screen video hero, solid bar on subpages */}
      <header
        className={
          isLanding
            ? 'fixed inset-x-0 top-0 z-40 bg-gradient-to-b from-[#141314]/85 via-[#141314]/45 to-transparent text-[#fcfcfd]'
            : 'sticky top-0 z-40 border-b border-[#e0e0df] bg-[#ffffff]/95 text-[#201f20] backdrop-blur-md'
        }
      >
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-4 md:px-10">
          <Link
            to="/"
            className={`text-lg font-semibold tracking-tight no-underline ${
              isLanding ? 'text-[#fcfcfd]' : 'text-[#201f20]'
            }`}
          >
            {STRINGS.appName} ·{' '}
            <span className={isLanding ? 'text-[#8fa8ff]' : 'text-[#2e5bff]'}>
              {STRINGS.cityLabel}
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium md:flex"
          >
            <Link
              className={`transition-colors ${
                isLanding
                  ? 'text-[#fcfcfd]/90 hover:text-[#ffffff]'
                  : 'text-[#494949] hover:text-[#2e5bff]'
              }`}
              to="/location"
            >
              Location
            </Link>
            <Link
              className={`transition-colors ${
                isLanding
                  ? 'text-[#fcfcfd]/90 hover:text-[#ffffff]'
                  : 'text-[#494949] hover:text-[#2e5bff]'
              }`}
              to="/browse"
            >
              Browse Deals
            </Link>
            <Link
              className={`transition-colors ${
                isLanding
                  ? 'text-[#fcfcfd]/90 hover:text-[#ffffff]'
                  : 'text-[#494949] hover:text-[#2e5bff]'
              }`}
              to="/reservations"
            >
              My Orders
            </Link>
            <Link
              className={`transition-colors ${
                isLanding
                  ? 'text-[#fcfcfd]/90 hover:text-[#ffffff]'
                  : 'text-[#494949] hover:text-[#2e5bff]'
              }`}
              to="/business"
            >
              Business
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {auth.user ? (
              <Link
                className={`inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold transition-colors ${
                  isLanding
                    ? 'border border-[#fcfcfd]/40 bg-[#141314]/60 text-[#fcfcfd] backdrop-blur-xs hover:bg-[#fcfcfd] hover:text-[#141314]'
                    : 'bg-[#f7f6f6] text-[#201f20] hover:bg-[#e0e0df]'
                }`}
                to="/account"
              >
                Account
              </Link>
            ) : (
              <Link
                className="inline-flex min-h-11 items-center rounded-full bg-[#2e5bff] px-5 text-sm font-semibold text-[#fcfcfd] transition-colors hover:bg-[#1e46d8]"
                to="/auth"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="w-full flex-1" tabIndex={-1}>
        <Suspense
          fallback={
            <SubpageContainer>
              <Skeleton height="240px" />
            </SubpageContainer>
          }
        >
          <Routes>
            <Route path="/" element={<LandingPage />} />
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
                <SubpageContainer>
                  <MyReservationsPage auth={auth} />
                </SubpageContainer>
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
                <SubpageContainer>
                  <AccountPage auth={auth} />
                </SubpageContainer>
              }
            />
            <Route
              path="/business"
              element={
                <SubpageContainer>
                  <BusinessDashboardPage auth={auth} />
                </SubpageContainer>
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

      {/* Section 8: Footer (full-width band with 1360px inner grid) */}
      <footer className="border-t border-[#e0e0df] bg-[#f7f6f6] px-6 pt-12 pb-24 text-[#494949] md:px-10 md:pb-12">
        <div className="mx-auto max-w-[1360px] space-y-10">
          <div className="grid gap-8 sm:grid-cols-3">
            <div>
              <h2 className="mb-3 text-sm font-semibold text-[#201f20]">Explore</h2>
              <ul className="m-0 list-none space-y-2 p-0 text-sm">
                <li>
                  <Link className="hover:text-[#2e5bff]" to="/location">
                    Check Location
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-[#2e5bff]" to="/browse">
                    Nearby Surplus Deals
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-[#2e5bff]" to="/reservations">
                    My Reservations
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="mb-3 text-sm font-semibold text-[#201f20]">For Kitchens</h2>
              <ul className="m-0 list-none space-y-2 p-0 text-sm">
                <li>
                  <Link className="hover:text-[#2e5bff]" to="/auth">
                    Business Sign Up
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-[#2e5bff]" to="/business">
                    Business Dashboard
                  </Link>
                </li>
                <li>
                  <a className="hover:text-[#2e5bff]" href="/#contact">
                    Partner Support
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="mb-3 text-sm font-semibold text-[#201f20]">Legal &amp; Compliance</h2>
              <ul className="m-0 list-none space-y-2 p-0 text-sm">
                <li>
                  <Link className="hover:text-[#2e5bff]" to="/legal/privacy">
                    Privacy Notice
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-[#2e5bff]" to="/legal/terms">
                    Terms of Use
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-[#2e5bff]" to="/legal/refunds">
                    Refund &amp; Cancellation
                  </Link>
                </li>
                <li>
                  <Link className="hover:text-[#2e5bff]" to="/legal/grievance">
                    Grievance Contact
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[#e0e0df] pt-8">
            <div className="text-2xl font-medium tracking-tight text-[#201f20]">
              {STRINGS.appName}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#606060]">
              <span>© {new Date().getFullYear()} Local Surplus Marketplace · Hyderabad</span>
              <div className="flex gap-4">
                <a className="hover:text-[#2e5bff]" href="#top">
                  Instagram
                </a>
                <a className="hover:text-[#2e5bff]" href="#top">
                  LinkedIn
                </a>
                <a className="hover:text-[#2e5bff]" href="#top">
                  X
                </a>
              </div>
              <span>Draft compliance pages marked for legal review.</span>
            </div>
          </div>
        </div>
      </footer>

      <nav
        className="fixed right-0 bottom-0 left-0 z-30 flex min-h-14 items-center justify-around border-t border-[#e0e0df] bg-[#ffffff]/95 px-2 backdrop-blur-md md:hidden"
        aria-label="Mobile quick navigation"
      >
        <Link
          className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-medium text-[#201f20]"
          to="/"
        >
          <Home className="h-5 w-5" aria-hidden="true" />
          Home
        </Link>
        <Link
          className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-medium text-[#201f20]"
          to="/location"
        >
          <MapPin className="h-5 w-5" aria-hidden="true" />
          Location
        </Link>
        <Link
          className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-medium text-[#201f20]"
          to="/browse"
        >
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          Browse
        </Link>
        <Link
          className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-medium text-[#201f20]"
          to="/reservations"
        >
          <Store className="h-5 w-5" aria-hidden="true" />
          Orders
        </Link>
        <Link
          className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-medium text-[#201f20]"
          to={auth.user ? '/account' : '/auth'}
        >
          <User className="h-5 w-5" aria-hidden="true" />
          {auth.user ? 'Account' : 'Sign in'}
        </Link>
      </nav>
    </div>
  );
}

/**
 * Root application component: routes + floating/sticky header + full-width footer.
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
