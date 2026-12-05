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

  it('renders landing page with What We Do, Our Services, and impact strip', async () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /What We Do/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Our Services/i })).toBeInTheDocument();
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
