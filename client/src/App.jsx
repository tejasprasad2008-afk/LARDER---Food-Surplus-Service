import { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { STRINGS } from './constants/strings.js';
import { Skeleton } from './components/ui/Skeleton.jsx';
import { useAuth } from './features/auth/useAuth.js';
import { BrowsePage } from './features/customer/BrowsePage.jsx';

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
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <Link to="/">{STRINGS.appName}</Link> · {STRINGS.cityLabel}
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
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
              <Route path="/" element={<BrowsePage />} />
              <Route path="/listings/:id" element={<ListingDetailPage auth={auth} />} />
              <Route path="/reservations" element={<MyReservationsPage auth={auth} />} />
              <Route path="/auth" element={<AuthPage onSuccess={auth.refreshProfile} />} />
              <Route path="/account" element={<AccountPage auth={auth} />} />
              <Route path="/business" element={<BusinessDashboardPage auth={auth} />} />
            </Routes>
          </Suspense>
        </main>
        <footer className="app-footer">{STRINGS.footerNote}</footer>
        <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
          <Link to="/">Browse</Link>
          <Link to="/reservations">My Orders</Link>
          {auth.user ? <Link to="/account">Account</Link> : <Link to="/auth">Sign in</Link>}
        </nav>
      </div>
    </BrowserRouter>
  );
}

export default App;
