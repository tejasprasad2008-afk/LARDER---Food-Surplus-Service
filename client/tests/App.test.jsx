import { render, screen, waitFor } from '@testing-library/react';
import { axe } from 'jest-axe';
import App from '../src/App.jsx';

describe('App shell', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: { listings: [], mealsRescued: 42 },
      }),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders nearby deals heading and impact strip', async () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /Nearby Surplus Deals/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/42/)).toBeInTheDocument();
    });
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/meals rescued/i)).toBeInTheDocument();
    });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
