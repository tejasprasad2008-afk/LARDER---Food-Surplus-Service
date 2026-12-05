import { useState } from 'react';
import { supabase } from '../../services/supabaseClient.js';
import { apiRequest } from '../../services/apiClient.js';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import './AuthPage.css';

/**
 * Sign-in and sign-up page supporting email/password, magic link, and Google Sign-In.
 * @param {object} props
 * @param {() => void} [props.onSuccess] - Callback after completing auth/onboarding.
 */
export function AuthPage({ onSuccess }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('customer');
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
    <section className="auth-container" aria-labelledby="auth-heading">
      <Card>
        <h1 id="auth-heading">{mode === 'signin' ? 'Sign in' : 'Create an account'}</h1>
        <div className="auth-tabs" role="group" aria-label="Authentication mode">
          <Button
            variant={mode === 'signin' ? 'primary' : 'secondary'}
            onClick={() => setMode('signin')}
          >
            Sign in
          </Button>
          <Button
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
              <fieldset className="auth-role-group">
                <legend>I am joining as a</legend>
                <div className="auth-role-options">
                  <label className="auth-radio-label">
                    <input
                      type="radio"
                      name="role"
                      value="customer"
                      checked={role === 'customer'}
                      onChange={() => setRole('customer')}
                    />
                    Customer
                  </label>
                  <label className="auth-radio-label">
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
            <label className="auth-checkbox-row">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
              />
              <span>
                I agree to the <a href="/legal/privacy">Privacy Notice</a> (draft, needs legal
                review).
              </span>
            </label>
          ) : null}

          <div className="auth-actions">
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>
            {mode === 'signin' ? (
              <Button variant="secondary" onClick={handleMagicLink} disabled={submitting}>
                Send magic link instead
              </Button>
            ) : null}
          </div>
        </form>

        <div className="auth-divider">or</div>
        <div className="auth-actions">
          <Button variant="secondary" onClick={handleGoogleSignIn} disabled={submitting}>
            Continue with Google
          </Button>
        </div>
      </Card>
    </section>
  );
}
