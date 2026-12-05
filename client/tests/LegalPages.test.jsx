import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { axe } from 'jest-axe';
import { LegalPage } from '../src/features/legal/LegalPages.jsx';

describe('LegalPage', () => {
  it.each([
    ['privacy', 'Privacy Notice'],
    ['terms', 'Terms of Use'],
    ['refunds', 'Refund & Cancellation Policy'],
    ['grievance', 'Grievance Contact'],
  ])('renders %s with draft badge and zero axe violations', async (docKey, heading) => {
    const { container } = render(
      <MemoryRouter>
        <LegalPage docKey={docKey} />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    expect(screen.getByText(/Draft — Needs legal review/i)).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
