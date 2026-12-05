import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { axe } from 'jest-axe';
import { ListingCard } from '../src/features/customer/ListingCard.jsx';
import { CountdownChip } from '../src/components/ui/CountdownChip.jsx';
import { HeroSlider } from '../src/features/customer/HeroSlider.jsx';
import { LocationPage } from '../src/features/customer/LocationPage.jsx';

describe('Customer UI components', () => {
  it('renders ListingCard with FSSAI/diet/allergens/directions and zero axe violations', async () => {
    const now = Date.now();
    const listing = {
      id: 'bbbb1111-1111-1111-1111-111111111101',
      title: 'Multigrain Sourdough Loaf',
      business_name: 'Deccan Oven Bakery',
      business_lat: 17.4483,
      business_lng: 78.3489,
      distance_km: 1.2,
      diet_type: 'veg',
      allergens: ['gluten'],
      current_price: 110,
      original_price: 220,
      quantity_left: 3,
      made_at_label: 'Made today at 4:30 PM',
      freshness: { code: 'fresh', label: 'Fresh' },
      pickup_end: new Date(now + 90 * 60_000).toISOString(),
    };

    const { container } = render(
      <MemoryRouter>
        <ListingCard listing={listing} nowMs={now} />
      </MemoryRouter>
    );

    expect(screen.getByText('Multigrain Sourdough Loaf')).toBeInTheDocument();
    expect(screen.getByText(/Allergens: gluten/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get directions/i })).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('announces CountdownChip at meaningful threshold with zero axe violations', async () => {
    const now = Date.now();
    const pickupEnd = new Date(now + 15 * 60_000).toISOString();

    const { container } = render(
      <CountdownChip pickupEnd={pickupEnd} nowMs={now} itemLabel="Sourdough" />
    );

    expect(screen.getByText(/Sourdough: 15 minutes remaining/i)).toBeInTheDocument();
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders HeroSlider with slide controls and zero axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <HeroSlider />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Browse Deals/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Slide 1/i })).toHaveAttribute(
      'aria-current',
      'true'
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders LocationPage with Gachibowli default and zero axe violations', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { listings: [] } }),
    });

    const { container } = render(
      <MemoryRouter>
        <LocationPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /Check Your Location/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Gachibowli \(Default\)/i })).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
    vi.restoreAllMocks();
  });
});
