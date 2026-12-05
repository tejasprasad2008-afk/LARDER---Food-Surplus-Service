import { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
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
 * Root application component with semantic landmarks, skip link, route splitting, and mobile nav.
 */
export function App() {
  const auth = useAuth();

  return (
    <BrowserRouter>
      <div className="app-shell">
        <a className="skip-link" href="#main-content">
          {STRINGS.skipToMain}
        </a>
        <header className="app-header">
          <nav
            aria-label="Primary navigation"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 'var(--space-3)',
            }}
          >
            <div>
              <Link to="/">{STRINGS.appName}</Link> · {STRINGS.cityLabel}
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
              <Link to="/location">Location</Link>
              <Link to="/browse">Browse Deals</Link>
              <Link to="/reservations">My Orders</Link>
              {auth.user && auth.profile?.role === 'business' ? (
                <Link to="/business">Business</Link>
              ) : null}
              {auth.user ? <Link to="/account">Account</Link> : <Link to="/auth">Sign in</Link>}
            </div>
          </nav>
        </header>
        <main id="main-content" className="app-main" tabIndex={-1}>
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
        <footer className="app-footer">
          <div>{STRINGS.footerNote}</div>
          <nav
            aria-label="Legal and compliance"
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 'var(--space-4)',
              flexWrap: 'wrap',
              marginTop: 'var(--space-2)',
            }}
          >
            <Link to="/legal/privacy">Privacy Notice</Link>
            <Link to="/legal/terms">Terms</Link>
            <Link to="/legal/refunds">Refunds &amp; Cancellation</Link>
            <Link to="/legal/grievance">Grievance Contact</Link>
          </nav>
        </footer>
        <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
          <Link to="/">Home</Link>
          <Link to="/location">Location</Link>
          <Link to="/browse">Browse</Link>
          <Link to="/reservations">Orders</Link>
          {auth.user ? <Link to="/account">Account</Link> : <Link to="/auth">Sign in</Link>}
        </nav>
      </div>
    </BrowserRouter>
  );
}

export default App;
