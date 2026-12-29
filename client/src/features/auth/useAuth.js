import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../services/supabaseClient.js';
import { apiRequest } from '../../services/apiClient.js';
import { MOCK } from '../../mock/isMock.js';
import { useMockAuth } from '../../mock/useMockAuth.js';

/**
 * Manages Supabase Auth session and fetches the server-side user profile.
 * @returns {object} Auth state and actions.
 */
function useSupabaseAuth() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  const fetchProfile = useCallback(async (accessToken) => {
    if (!accessToken) {
      setProfile(null);
      return null;
    }
    try {
      const data = await apiRequest('/auth/me', { token: accessToken });
      setProfile(data.profile || null);
      return data.profile || null;
    } catch {
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const nextSession = data?.session || null;
      setSession(nextSession);
      fetchProfile(nextSession?.access_token).finally(() => {
        if (active) setLoading(false);
      });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      fetchProfile(nextSession?.access_token);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    try {
      sessionStorage.removeItem('surplus_location');
      sessionStorage.removeItem('larder_area');
      localStorage.removeItem('larder_last_listing_draft');
    } catch {
      // Ignore storage errors
    }
    setSession(null);
    setProfile(null);
  }, []);

  return {
    session,
    user: session?.user || null,
    accessToken: session?.access_token || '',
    profile,
    loading,
    refreshProfile: () => fetchProfile(session?.access_token),
    signOut,
  };
}

/** Real Supabase session, or the demo session in mock mode. */
export const useAuth = MOCK ? useMockAuth : useSupabaseAuth;
