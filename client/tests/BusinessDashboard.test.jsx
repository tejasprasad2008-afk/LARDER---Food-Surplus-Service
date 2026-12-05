import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { QuickListingForm } from '../src/features/business/QuickListingForm.jsx';
import { BusinessProfileForm } from '../src/features/business/BusinessProfileForm.jsx';

describe('Business UI components', () => {
  it('renders BusinessProfileForm with pending badge and zero axe violations', async () => {
    const { container } = render(
      <BusinessProfileForm
        token="test-token"
        business={{
          name: 'Deccan Oven',
          address: 'Gachibowli, Hyderabad',
          phone: '+919849000001',
          fssai_number: '99990000000001',
          verified: false,
          cancel_cutoff_minutes: 30,
        }}
        onSaved={() => {}}
      />
    );

    expect(screen.getByText('Pending verification')).toBeInTheDocument();
    expect(screen.getByLabelText(/FSSAI licence/i)).toHaveValue('99990000000001');

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders QuickListingForm, updates default prices, and has zero axe violations', async () => {
    const { container } = render(
      <QuickListingForm
        token="test-token"
        verified={true}
        templates={[]}
        onCreated={() => {}}
        onTemplateSaved={() => {}}
      />
    );

    const origInput = screen.getByLabelText(/Original \(₹\)/i);
    fireEvent.change(origInput, { target: { value: '300' } });

    expect(screen.getByLabelText(/Start \(₹\)/i)).toHaveValue(195);
    expect(screen.getByLabelText(/Floor \(₹\)/i)).toHaveValue(120);

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
