import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LogIn, Mail, Sparkles } from 'lucide-react';
import { supabase } from '../../services/supabaseClient.js';
import { apiRequest } from '../../services/apiClient.js';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { MOCK } from '../../mock/isMock.js';
import { DemoSignIn } from '../../mock/DemoSignIn.jsx';

/**
 * Sign-in and sign-up page supporting email/password, magic link, and Google Sign-In.
 * @param {object} props
 * @param {() => void} [props.onSuccess] - Callback after completing auth/onboarding.
 */
export function AuthPage({ onSuccess }) {
  return MOCK ? <DemoSignIn onSuccess={onSuccess} /> : <CredentialAuthPage onSuccess={onSuccess} />;
}

function CredentialAuthPage({ onSuccess }) {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'business' ? 'business' : 'customer';
  const initialMode =
    searchParams.get('mode') === 'signup' || searchParams.get('role') === 'business'
      ? 'signup'
      : 'signin';

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState(initialRole);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (!supabase) {
      setErrorMsg('Supabase Auth is not configured in environment variables.');
      return;
    }

    if (mode === 'signup' && !consentAccepted) {
      setErrorMsg('Please agree to the Privacy Notice before creating an account.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setStatusMsg('Signed in successfully.');
        onSuccess?.();
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data?.session?.access_token) {
          await apiRequest('/auth/onboard', {
            method: 'POST',
            token: data.session.access_token,
            body: JSON.stringify({ role, displayName, consentAccepted: true }),
          });
          onSuccess?.();
        } else {
          setStatusMsg('Check your email to confirm your account, then sign in.');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMagicLink = async () => {
    setErrorMsg('');
    setStatusMsg('');
    if (!supabase) {
      setErrorMsg('Supabase Auth is not configured in environment variables.');
      return;
    }
    if (!email) {
      setErrorMsg('Enter your email address first to receive a magic link.');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email });
      if (error) throw error;
      setStatusMsg('Magic link sent! Check your inbox.');
    } catch (err) {
      setErrorMsg(err.message || 'Could not send magic link');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    if (!supabase) {
      setErrorMsg('Supabase Auth is not configured in environment variables.');
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/location`,
      },
    });
    if (error) setErrorMsg(error.message);
  };

  return (
    <section className="mx-auto max-w-md" aria-labelledby="auth-heading">
      <Card>
        <h1 id="auth-heading" className="text-2xl font-extrabold text-slate-900">
          {mode === 'signin' ? 'Sign in' : 'Create an account'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {mode === 'signin'
            ? 'Welcome back! Sign in to reserve surplus food or manage your kitchen.'
            : 'Join Hyderabad’s surplus food community in seconds.'}
        </p>

        <div className="my-4 flex gap-2" role="group" aria-label="Authentication mode">
          <Button
            className="flex-1"
            variant={mode === 'signin' ? 'primary' : 'secondary'}
            onClick={() => setMode('signin')}
          >
            Sign in
          </Button>
          <Button
            className="flex-1"
            variant={mode === 'signup' ? 'primary' : 'secondary'}
            onClick={() => setMode('signup')}
          >
            Sign up
          </Button>
        </div>

        <Toast tone="error">{errorMsg}</Toast>
        <Toast tone="success">{statusMsg}</Toast>

        <form onSubmit={handleSubmit} noValidate>
          {mode === 'signup' ? (
            <>
              <Input
                label="Your name"
                name="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
              <fieldset className="mb-4 rounded-xl border border-slate-300 p-3">
                <legend className="px-1 text-sm font-semibold text-slate-800">
                  I am joining as a
                </legend>
                <div className="mt-1 flex gap-6">
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                    <input
                      type="radio"
                      name="role"
                      value="customer"
                      checked={role === 'customer'}
                      onChange={() => setRole('customer')}
                    />
                    Customer
                  </label>
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
                    <input
                      type="radio"
                      name="role"
                      value="business"
                      checked={role === 'business'}
                      onChange={() => setRole('business')}
                    />
                    Business
                  </label>
                </div>
              </fieldset>
            </>
          ) : null}

          <Input
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {mode === 'signup' ? (
            <label className="mb-4 flex min-h-11 cursor-pointer items-start gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
              />
              <span>
                I agree to the{' '}
                <Link className="font-semibold text-emerald-800 underline" to="/legal/privacy">
                  Privacy Notice
                </Link>{' '}
                (draft, needs legal review).
              </span>
            </label>
          ) : null}

          <div className="flex flex-col gap-3">
            <Button type="submit" disabled={submitting}>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>
            {mode === 'signin' ? (
              <Button variant="secondary" onClick={handleMagicLink} disabled={submitting}>
                <Mail className="h-4 w-4" aria-hidden="true" />
                Send magic link instead
              </Button>
            ) : null}
          </div>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs font-semibold text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          OR
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="flex flex-col">
          <Button variant="secondary" onClick={handleGoogleSignIn} disabled={submitting}>
            <Sparkles className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            Continue with Google
          </Button>
        </div>
      </Card>
    </section>
  );
}
