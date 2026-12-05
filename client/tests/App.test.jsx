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

  it('renders 8-section landing page with hero, What We Do, Gallery, Plans, Testimonials, Contact', async () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /Good food rescued before closing time/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /What We Do/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /What You Can Rescue/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Simple Plans/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Across Hyderabad/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Get in Touch/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('42')).toBeInTheDocument();
    });
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<App />);
    await waitFor(() => {
      expect(screen.getByText('42')).toBeInTheDocument();
    });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
