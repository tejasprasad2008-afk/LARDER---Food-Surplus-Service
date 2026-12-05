import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Trash2, UserCheck } from 'lucide-react';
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
      <section className="mx-auto max-w-lg" aria-labelledby="account-heading">
        <Card>
          <h1 id="account-heading" className="text-2xl font-extrabold text-slate-900">
            Account
          </h1>
          <p className="mt-2 text-slate-600">You are not signed in.</p>
          <Link
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-emerald-700 px-4 font-bold text-white hover:bg-emerald-800"
            to="/auth"
          >
            Go to Sign in
          </Link>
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
    <section className="mx-auto max-w-lg" aria-labelledby="account-heading">
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h1 id="account-heading" className="flex items-center gap-2 text-2xl font-extrabold">
            <UserCheck className="h-6 w-6 text-emerald-700" aria-hidden="true" />
            My Account
          </h1>
          <Badge tone="success">{auth.profile?.role || 'customer'}</Badge>
        </div>

        <Toast tone="error">{error}</Toast>
        <Toast tone="success">{message}</Toast>

        <div className="mb-6 space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
          <p className="m-0">
            <strong className="text-slate-700">Name:</strong>{' '}
            {auth.profile?.display_name || 'Not set'}
          </p>
          <p className="m-0">
            <strong className="text-slate-700">Email:</strong> {auth.user.email}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={auth.signOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
          {!confirming ? (
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              <Trash2 className="h-4 w-4 text-red-700" aria-hidden="true" />
              Delete my account and data
            </Button>
          ) : (
            <Button variant="danger" onClick={handleDeleteAccount} disabled={busy}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {busy ? 'Deleting...' : 'Confirm permanent deletion'}
            </Button>
          )}
        </div>
      </Card>
    </section>
  );
}
