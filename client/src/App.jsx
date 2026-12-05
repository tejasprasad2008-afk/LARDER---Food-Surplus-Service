import { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
import { Home, Leaf, MapPin, ShoppingBag, Store, User } from 'lucide-react';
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
 * Root application component with sticky header, route splitting, and mobile bottom nav.
 */
export function App() {
  const auth = useAuth();

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-[#f8faf8] text-slate-900">
        <a className="skip-link" href="#main-content">
          {STRINGS.skipToMain}
        </a>

        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
          <nav
            aria-label="Primary navigation"
            className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3"
          >
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-emerald-800 no-underline"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white">
                <Leaf className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>{STRINGS.appName}</span>
              <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 sm:inline">
                {STRINGS.cityLabel}
              </span>
            </Link>

            <div className="hidden items-center gap-5 text-sm font-semibold text-slate-700 md:flex">
              <Link className="hover:text-emerald-700" to="/location">
                Location
              </Link>
              <Link className="hover:text-emerald-700" to="/browse">
                Browse Deals
              </Link>
              <Link className="hover:text-emerald-700" to="/reservations">
                My Orders
              </Link>
              {auth.user && auth.profile?.role === 'business' ? (
                <Link className="hover:text-emerald-700" to="/business">
                  Business
                </Link>
              ) : null}
              {auth.user ? (
                <Link
                  className="inline-flex min-h-10 items-center rounded-xl bg-emerald-50 px-3.5 font-bold text-emerald-800 hover:bg-emerald-100"
                  to="/account"
                >
                  Account
                </Link>
              ) : (
                <Link
                  className="inline-flex min-h-10 items-center rounded-xl bg-emerald-700 px-4 font-bold text-white hover:bg-emerald-800"
                  to="/auth"
                >
                  Sign in
                </Link>
              )}
            </div>
          </nav>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 md:py-8 md:pb-10"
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

        <footer className="border-t border-slate-200 bg-white px-4 py-6 pb-24 text-center text-sm text-slate-600 md:pb-6">
          <div className="font-semibold text-slate-800">{STRINGS.footerNote}</div>
          <nav
            aria-label="Legal and compliance"
            className="mt-2 flex flex-wrap justify-center gap-4"
          >
            <Link className="underline hover:text-emerald-700" to="/legal/privacy">
              Privacy Notice
            </Link>
            <Link className="underline hover:text-emerald-700" to="/legal/terms">
              Terms
            </Link>
            <Link className="underline hover:text-emerald-700" to="/legal/refunds">
              Refunds &amp; Cancellation
            </Link>
            <Link className="underline hover:text-emerald-700" to="/legal/grievance">
              Grievance Contact
            </Link>
          </nav>
        </footer>

        <nav
          className="fixed right-0 bottom-0 left-0 z-30 flex min-h-14 items-center justify-around border-t border-slate-200 bg-white/95 px-2 backdrop-blur-md md:hidden"
          aria-label="Mobile quick navigation"
        >
          <Link
            className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-semibold text-slate-700"
            to="/"
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            Home
          </Link>
          <Link
            className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-semibold text-slate-700"
            to="/location"
          >
            <MapPin className="h-5 w-5" aria-hidden="true" />
            Location
          </Link>
          <Link
            className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-semibold text-slate-700"
            to="/browse"
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            Browse
          </Link>
          <Link
            className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-semibold text-slate-700"
            to="/reservations"
          >
            <Store className="h-5 w-5" aria-hidden="true" />
            Orders
          </Link>
          <Link
            className="flex min-h-11 flex-col items-center justify-center px-2 text-xs font-semibold text-slate-700"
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
