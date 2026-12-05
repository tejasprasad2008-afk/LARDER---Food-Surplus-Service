import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '../../components/ui/Badge.jsx';
import { Card } from '../../components/ui/Card.jsx';

// LEGAL-REVIEW: Draft compliance pages — require human legal review before public launch.

const LEGAL_CONTENT = {
  privacy: {
    title: 'Privacy Notice',
    body: [
      'We collect only the minimum personal data needed to operate Local Surplus Marketplace: your email address, display name, role (customer or business), and order history.',
      'Your location (latitude/longitude) is used only for the current nearby search and is not stored on our servers unless you explicitly save a favourite place.',
      'If a business uses the optional photo-to-draft feature, the uploaded food photo is sent to the Google Gemini API solely to suggest a draft title, category, diet type, and allergens; the business reviews and confirms all details before publishing.',
      'You can permanently delete your account and personal data at any time from your Account page ("Delete my account and data").',
    ],
  },
  terms: {
    title: 'Terms of Use',
    body: [
      'Local Surplus Marketplace connects local bakeries, cafés, and restaurants in Hyderabad with customers to reduce food waste.',
      'All food listed on the platform is surplus end-of-day food offered for pickup only. Eat within the stated best-before time.',
      'Every listing and reservation receipt displays the seller business name and 14-digit FSSAI licence/registration number.',
      'The platform never presents surplus food as "fresh from the oven" or as anything other than surplus food.',
    ],
  },
  refunds: {
    title: 'Refund & Cancellation Policy',
    body: [
      'MVP orders are pay-at-counter: no online payment is collected at reservation time.',
      'Customers may cancel an active reservation without penalty until the cut-off set by the business (default: 30 minutes before pickup end).',
      'Reservations not collected before the pickup window ends are marked as no-show.',
    ],
  },
  grievance: {
    title: 'Grievance Contact',
    body: [
      'For food safety, privacy, or platform concerns, please contact our Grievance Officer (placeholder — needs legal review):',
      'Email: grievance@surplusmarket.example · City: Hyderabad, Telangana, India.',
      'Please include your reservation ID or business FSSAI number when reporting an issue.',
    ],
  },
};

/**
 * Renders draft compliance & legal pages clearly marked as needing legal review.
 * @param {object} props
 * @param {'privacy' | 'terms' | 'refunds' | 'grievance'} props.docKey
 */
export function LegalPage({ docKey }) {
  const doc = LEGAL_CONTENT[docKey] || LEGAL_CONTENT.privacy;

  return (
    <section className="mx-auto max-w-2xl space-y-4" aria-labelledby="legal-heading">
      <Link
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-emerald-800 hover:underline"
        to="/"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 id="legal-heading" className="text-2xl font-extrabold text-slate-900">
            {doc.title}
          </h1>
          <Badge tone="warning">Draft — Needs legal review</Badge>
        </div>
        {doc.body.map((paragraph) => (
          <p key={paragraph} className="text-sm leading-relaxed text-slate-700">
            {paragraph}
          </p>
        ))}
      </Card>
    </section>
  );
}
