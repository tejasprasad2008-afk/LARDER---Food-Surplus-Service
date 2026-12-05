import { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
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
 * Root application component: Section 1 (Site header) + routes + Section 8 (Footer).
 */
export function App() {
  const auth = useAuth();

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-[#ffffff] text-[#201f20]">
        <a className="skip-link" href="#main-content">
          {STRINGS.skipToMain}
        </a>

        {/* Section 1: Site header (brand row above full-width navigation with 4 links and action) */}
        <header className="border-b border-[#e0e0df] bg-[#ffffff]">
          <div className="mx-auto max-w-[1200px] px-6 py-4">
            <div className="flex items-center justify-between pb-3">
              <Link
                to="/"
                className="text-lg font-semibold tracking-tight text-[#201f20] no-underline"
              >
                {STRINGS.appName} · <span className="text-[#2e5bff]">{STRINGS.cityLabel}</span>
              </Link>
              <div className="hidden text-xs font-medium text-[#606060] sm:block">
                {STRINGS.tagline}
              </div>
            </div>

            <nav
              aria-label="Primary navigation"
              className="flex flex-wrap items-center justify-between gap-4 border-t border-[#e0e0df] pt-3"
            >
              <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-[#494949]">
                <Link className="hover:text-[#2e5bff]" to="/location">
                  Location
                </Link>
                <Link className="hover:text-[#2e5bff]" to="/browse">
                  Browse Deals
                </Link>
                <Link className="hover:text-[#2e5bff]" to="/reservations">
                  My Orders
                </Link>
                <Link className="hover:text-[#2e5bff]" to="/business">
                  Business
                </Link>
              </div>
              <div>
                {auth.user ? (
                  <Link
                    className="inline-flex min-h-11 items-center rounded-full bg-[#f7f6f6] px-5 text-sm font-semibold text-[#201f20] hover:bg-[#e0e0df]"
                    to="/account"
                  >
                    Account
                  </Link>
                ) : (
                  <Link
                    className="inline-flex min-h-11 items-center rounded-full bg-[#2e5bff] px-5 text-sm font-semibold text-[#fcfcfd] hover:bg-[#1e46d8]"
                    to="/auth"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </nav>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1200px] flex-1 px-6 py-10 pb-24 md:py-14 md:pb-16"
          tabIndex={-1}
        >
          <Suspense fallback={<Skeleton height="240px" />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/location" element={<LocationPage />} />
              <Route path="/browse" element={<BrowsePage />} />
              <Route path="/listings/:id" element={<ListingDetailPage auth={auth} />} />
              <Route path="/reservations" element={<MyReservationsPage auth={auth} />} />
              <Route path="/auth" element={<AuthRoute auth={auth} />} />
              <Route path="/account" element={<AccountPage auth={auth} />} />
              <Route path="/business" element={<BusinessDashboardPage auth={auth} />} />
              <Route path="/legal/privacy" element={<LegalPage docKey="privacy" />} />
              <Route path="/legal/terms" element={<LegalPage docKey="terms" />} />
              <Route path="/legal/refunds" element={<LegalPage docKey="refunds" />} />
              <Route path="/legal/grievance" element={<LegalPage docKey="grievance" />} />
            </Routes>
          </Suspense>
        </main>

        {/* Section 8: Footer (3 grouped link columns above, full-width brand, social/copyright/note) */}
        <footer className="border-t border-[#e0e0df] bg-[#f7f6f6] px-6 pt-12 pb-24 text-[#494949] md:pb-12">
          <div className="mx-auto max-w-[1200px] space-y-10">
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
                <h2 className="mb-3 text-sm font-semibold text-[#201f20]">
                  Legal &amp; Compliance
                </h2>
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
    </BrowserRouter>
  );
}

export default App;
