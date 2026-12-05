import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { apiRequest } from './services/apiClient.js';
import { STRINGS } from './constants/strings.js';
import { Button } from './components/ui/Button.jsx';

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
  return (
    <BrowserRouter>
      <div className="app-shell">
        <a className="skip-link" href="#main-content">
          {STRINGS.skipToMain}
        </a>
        <header className="app-header">
          <strong>{STRINGS.appName}</strong> · {STRINGS.cityLabel}
        </header>
        <main id="main-content" className="app-main" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<HomePage />} />
          </Routes>
        </main>
        <footer className="app-footer">{STRINGS.footerNote}</footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
