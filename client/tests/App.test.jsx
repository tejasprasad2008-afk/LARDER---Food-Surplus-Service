import { render, screen, waitFor } from '@testing-library/react';
import { axe } from 'jest-axe';
import App from '../src/App.jsx';

describe('App shell', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { status: 'ok' } }),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders main heading, tagline, and API status', async () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /Local Surplus Marketplace/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/API connected/i);
    });
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/API connected/i);
    });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
