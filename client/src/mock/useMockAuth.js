import { useSyncExternalStore } from 'react';
import { getDemoUser, setDemoRole, subscribeDemoUser } from './session.js';

/** Same shape as `useAuth`, backed by the demo session. */
export function useMockAuth() {
  const user = useSyncExternalStore(subscribeDemoUser, getDemoUser);
  return {
    session: user ? { access_token: 'mock-token' } : null,
    user,
    accessToken: user ? 'mock-token' : '',
    profile: user,
    loading: false,
    refreshProfile: async () => getDemoUser(),
    signOut: async () => {
      sessionStorage.removeItem('surplus_location');
      setDemoRole(null);
    },
  };
}
