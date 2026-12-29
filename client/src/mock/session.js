/** Demo sign-in state for mock mode. No credentials are involved. */
import { DEMO_CUSTOMER, DEMO_KITCHEN } from './seed.js';

const KEY = 'larder_mock_role';
const listeners = new Set();
const USERS = { customer: DEMO_CUSTOMER, business: DEMO_KITCHEN };

export const getDemoUser = () => USERS[localStorage.getItem(KEY)] || null;

export function setDemoRole(role) {
  if (role) localStorage.setItem(KEY, role);
  else localStorage.removeItem(KEY);
  listeners.forEach((fn) => fn());
}

export function subscribeDemoUser(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
