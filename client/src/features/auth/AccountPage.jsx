import { useState } from 'react';
import { apiRequest } from '../../services/apiClient.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

/**
 * Account management page with sign out and working account deletion endpoint.
 * @param {object} props
 * @param {object} props.auth - Auth state from useAuth().
 */
export function AccountPage({ auth }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!auth.user) {
    return (
      <section aria-labelledby="account-heading">
        <Card>
          <h1 id="account-heading">Account</h1>
          <p>You are not signed in.</p>
          <a href="/auth">Go to Sign in</a>
        </Card>
      </section>
    );
  }

  const handleDeleteAccount = async () => {
    setBusy(true);
    setError('');
    try {
      await apiRequest('/account', { method: 'DELETE', token: auth.accessToken });
      await auth.signOut();
      setMessage('Your account and personal data have been deleted.');
    } catch (err) {
      setError(err.message || 'Could not delete account');
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <section aria-labelledby="account-heading">
      <Card>
        <h1 id="account-heading">My Account</h1>
        <Toast tone="error">{error}</Toast>
        <Toast tone="success">{message}</Toast>
        <p>
          <strong>Name:</strong> {auth.profile?.display_name || 'Not set'}
        </p>
        <p>
          <strong>Email:</strong> {auth.user.email}
        </p>
        <p>
          <strong>Role:</strong> <Badge tone="success">{auth.profile?.role || 'customer'}</Badge>
        </p>

        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={auth.signOut}>
            Sign out
          </Button>
          {!confirming ? (
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              Delete my account and data
            </Button>
          ) : (
            <Button onClick={handleDeleteAccount} disabled={busy}>
              {busy ? 'Deleting...' : 'Confirm permanent deletion'}
            </Button>
          )}
        </div>
      </Card>
    </section>
  );
}
