import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { axe } from 'jest-axe';
import App from '../src/App.jsx';

const mockUseAuth = vi.fn();

vi.mock('../src/features/auth/useAuth.js', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('App routing, roles, and landing page', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: { listings: [], mealsRescued: 42, reservations: [] },
      }),
    });
    mockUseAuth.mockReturnValue({
      session: null,
      user: null,
      accessToken: '',
      profile: null,
      loading: false,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows skeleton while auth session is loading without flashing landing page', () => {
    mockUseAuth.mockReturnValue({
      session: null,
      user: null,
      accessToken: '',
      profile: null,
      loading: true,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    render(<App />);
    expect(
      screen.queryByRole('heading', { name: /Good food, half the price, before closing time\./i })
    ).not.toBeInTheDocument();
  });

  it('renders landing page when signed out with zero accessibility violations', async () => {
    const { container } = render(<App />);

    expect(
      screen.getByRole('heading', { name: /Good food, half the price, before closing time\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Available before closing/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /How Larder works/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /What you can rescue/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/42 meals rescued/i)).toBeInTheDocument();
    });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  }, 15000);

  it('redirects signed-in customer from / to /home', async () => {
    mockUseAuth.mockReturnValue({
      session: { access_token: 'tok-cust' },
      user: { id: 'u1', email: 'cust@example.com' },
      accessToken: 'tok-cust',
      profile: { id: 'u1', role: 'customer', display_name: 'Aarav Rao' },
      loading: false,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Good evening, Aarav/i })).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe('/home');
  });

  it('redirects signed-in business from / to /dashboard', async () => {
    globalThis.fetch = vi.fn().mockImplementation((url) => {
      if (String(url).includes('/business/me')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              business: {
                id: 'b1',
                name: 'Deccan Oven Bakery',
                verified: true,
                fssai_number: '13624011000412',
              },
            },
          }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          data: { listings: [], templates: [], reservations: [] },
        }),
      });
    });

    mockUseAuth.mockReturnValue({
      session: { access_token: 'tok-biz' },
      user: { id: 'u2', email: 'biz@example.com' },
      accessToken: 'tok-biz',
      profile: { id: 'u2', role: 'business', display_name: 'Sneha' },
      loading: false,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Deccan Oven Bakery/i })).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe('/dashboard');
  });

  it('signs out via avatar menu and returns to /', async () => {
    const signOutMock = vi.fn().mockImplementation(async () => {
      sessionStorage.removeItem('surplus_location');
    });
    sessionStorage.setItem('surplus_location', JSON.stringify({ id: 'madhapur' }));

    mockUseAuth.mockReturnValue({
      session: { access_token: 'tok-cust' },
      user: { id: 'u1', email: 'cust@example.com' },
      accessToken: 'tok-cust',
      profile: { id: 'u1', role: 'customer', display_name: 'Aarav' },
      loading: false,
      refreshProfile: vi.fn(),
      signOut: signOutMock,
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Account menu/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Account menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Sign out/i }));

    await waitFor(() => {
      expect(signOutMock).toHaveBeenCalledTimes(1);
      expect(window.location.pathname).toBe('/');
      expect(sessionStorage.getItem('surplus_location')).toBeNull();
    });
  });
});
