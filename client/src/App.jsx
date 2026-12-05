import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { apiRequest } from './services/apiClient.js';
import { STRINGS } from './constants/strings.js';
import { Button } from './components/ui/Button.jsx';
import { useAuth } from './features/auth/useAuth.js';
import { AuthPage } from './features/auth/AuthPage.jsx';
import { AccountPage } from './features/auth/AccountPage.jsx';
import { BusinessDashboardPage } from './features/business/BusinessDashboardPage.jsx';

/**
 * Home placeholder page rendered during Phase 0 setup.
 */
function HomePage() {
  const [status, setStatus] = useState(STRINGS.healthChecking);

  const checkHealth = () => {
    setStatus(STRINGS.healthChecking);
    apiRequest('/health')
      .then((data) => {
        setStatus(`${STRINGS.healthConnected} (${data.status})`);
      })
      .catch(() => {
        setStatus(STRINGS.healthOffline);
      });
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <section aria-labelledby="home-heading">
      <h1 id="home-heading">{STRINGS.appName}</h1>
      <p>{STRINGS.tagline}</p>
      <p role="status">{status}</p>
      <Button onClick={checkHealth} variant="secondary">
        Refresh API Status
      </Button>
    </section>
  );
}

/**
 * Root application component with semantic landmarks and skip link.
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
              {auth.user && auth.profile?.role === 'business' ? (
                <Link to="/business">Business</Link>
              ) : null}
              {auth.user ? <Link to="/account">Account</Link> : <Link to="/auth">Sign in</Link>}
            </div>
          </nav>
        </header>
        <main id="main-content" className="app-main" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/auth" element={<AuthPage onSuccess={auth.refreshProfile} />} />
            <Route path="/account" element={<AccountPage auth={auth} />} />
            <Route path="/business" element={<BusinessDashboardPage auth={auth} />} />
          </Routes>
        </main>
        <footer className="app-footer">{STRINGS.footerNote}</footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
