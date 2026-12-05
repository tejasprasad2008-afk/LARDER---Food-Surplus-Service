import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

const GALLERY_ITEMS = [
  {
    src: '/images/gallery-1.svg',
    alt: 'Artisan sourdough and daily loaves',
    label: 'Bread & Loaves',
  },
  { src: '/images/gallery-2.svg', alt: 'Flaky croissants and morning pastries', label: 'Pastries' },
  { src: '/images/gallery-3.svg', alt: 'Celebration cake slices and tarts', label: 'Cakes' },
  {
    src: '/images/gallery-4.svg',
    alt: 'Freshly prepared sandwiches and wraps',
    label: 'Sandwiches',
  },
  {
    src: '/images/gallery-5.svg',
    alt: 'Warm millet and tiffin meal bowls',
    label: 'Meals & Bowls',
  },
  {
    src: '/images/gallery-6.svg',
    alt: 'Curated closing-time café surprise packs',
    label: 'Café Combos',
  },
];

const PLANS = [
  {
    name: 'Customer Access',
    price: '₹0',
    detail:
      'Browse nearby deals, filter by diet or budget, and reserve with pay-at-counter pickup.',
    cta: 'Check Location',
    to: '/location',
  },
  {
    name: 'Single Kitchen (MVP)',
    price: '₹0',
    detail:
      'List surplus items in under 30 seconds, use templates, and verify 6-character pickup codes.',
    cta: 'Join as Business',
    to: '/auth',
  },
  {
    name: 'Verified Bakery & Café',
    price: 'Pay at Counter',
    detail: '14-digit FSSAI badge, dynamic closing-time price drops, and waste-avoided analytics.',
    cta: 'Open Dashboard',
    to: '/business',
  },
  {
    name: 'Multi-Outlet Partner',
    price: 'Roadmap',
    detail:
      'Centralized analytics and NGO pay-it-forward surplus donations across Hyderabad branches.',
    cta: 'Contact Team',
    to: '#contact',
  },
];

const TESTIMONIALS = [
  {
    initials: 'AR',
    name: 'Aarav R.',
    role: 'Graduate Student, Gachibowli (Demo)',
    quote:
      'Checking Gachibowli deals after evening labs lets me pick up sourdough and millet bowls for half price before kitchens close.',
  },
  {
    initials: 'SK',
    name: 'Sneha K.',
    role: 'Bakery Owner, Madhapur (Demo)',
    quote:
      'Repeating yesterday’s listing takes two taps on my phone. Food that used to be thrown out now covers evening ingredients.',
  },
  {
    initials: 'VM',
    name: 'Vikram M.',
    role: 'Café Manager, HITEC City (Demo)',
    quote:
      'Every order locks the price at reservation and gives customers a 6-character code, so counter pickup stays fast at closing.',
  },
];

/**
 * 8-section landing page following the clean Host Grotesk + cobalt #2e5bff editorial system.
 */
export function LandingPage() {
  const [mealsRescued, setMealsRescued] = useState(0);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState('');

  useEffect(() => {
    apiRequest('/listings?lat=17.4483&lng=78.3489&limit=1')
      .then((data) => setMealsRescued(data.mealsRescued || 0))
      .catch(() => {});
  }, []);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMsg.trim()) return;
    setContactSent('Thanks for reaching out. Our Hyderabad team will reply by email.');
    setContactName('');
    setContactEmail('');
    setContactMsg('');
  };

  return (
    <div className="space-y-16 md:space-y-24">
      {/* Section 2: Hero */}
      <section aria-labelledby="hero-heading" className="space-y-8">
        <div className="relative overflow-hidden rounded-lg bg-[#141314]">
          <img
            src="/images/hero-surplus.svg"
            alt="Surplus bakery loaves and meal bowls ready for pickup in Hyderabad"
            className="h-[320px] w-full object-cover md:h-[460px]"
          />
          <div className="inset-0 flex flex-col justify-center bg-[#141314]/85 p-6 text-[#fcfcfd] md:absolute md:max-w-xl md:bg-transparent md:p-12">
            <h1
              id="hero-heading"
              className="m-0 text-[36px] leading-[1.1] font-medium tracking-tight md:text-[48px]"
            >
              Good food rescued before closing time.
            </h1>
            <p className="mt-4 text-base text-[#fcfcfd]/85">
              Reduce food waste, and help people get good food cheaply across Hyderabad.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/location"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#2e5bff] px-6 py-2.5 text-sm font-semibold text-[#fcfcfd] hover:bg-[#1e46d8]"
              >
                Find Surplus Deals
              </Link>
              <Link
                to="/auth"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#fcfcfd]/40 bg-[#141314]/60 px-6 py-2.5 text-sm font-semibold text-[#fcfcfd] hover:bg-[#fcfcfd]/10"
              >
                List Your Surplus
              </Link>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 border-b border-[#e0e0df] pb-8 md:flex-row md:items-end">
          <p className="m-0 max-w-md text-sm text-[#494949]">
            Trusted by local Hyderabad bakeries, cafés, and kitchens. Every listing shows the
            seller&apos;s 14-digit FSSAI number and pickup window.
          </p>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <div>
              <div className="text-2xl font-medium text-[#201f20]">{mealsRescued}</div>
              <div className="text-xs text-[#606060]">Meals rescued</div>
            </div>
            <div>
              <div className="text-2xl font-medium text-[#201f20]">8</div>
              <div className="text-xs text-[#606060]">Seeded kitchens</div>
            </div>
            <div>
              <div className="text-2xl font-medium text-[#201f20]">&lt; 30s</div>
              <div className="text-xs text-[#606060]">Listing flow</div>
            </div>
            <div>
              <div className="text-2xl font-medium text-[#201f20]">100%</div>
              <div className="text-xs text-[#606060]">FSSAI disclosed</div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: About */}
      <section aria-labelledby="about-heading" className="space-y-6">
        <h2
          id="about-heading"
          className="text-sm font-semibold tracking-wide text-[#2e5bff] uppercase"
        >
          What We Do
        </h2>
        <p className="m-0 max-w-3xl text-2xl leading-snug font-medium text-[#201f20] md:text-3xl">
          Every evening, bakeries and cafés in Gachibowli, Madhapur, HITEC City, and Banjara Hills
          have fresh unsold food left at closing.
        </p>
        <div className="grid gap-8 text-base text-[#494949] md:grid-cols-2">
          <p className="m-0">
            Instead of discarding edible bread, pastries, sandwiches, and tiffin bowls, verified
            kitchens publish surplus quantities in under 30 seconds. Prices drop linearly toward a
            floor price as the pickup window closes.
          </p>
          <p className="m-0">
            Customers check their neighbourhood (defaulting to Gachibowli), filter by diet type or
            budget, reserve atomically without overselling, and collect at the counter with a
            6-character QR pickup code.
          </p>
        </div>
      </section>

      {/* Section 4: Gallery (6 full-bleed images) */}
      <section aria-labelledby="gallery-heading" className="space-y-6">
        <h2 id="gallery-heading" className="text-2xl font-medium text-[#201f20]">
          What You Can Rescue
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY_ITEMS.map((item) => (
            <figure key={item.label} className="m-0 overflow-hidden rounded-lg bg-[#f7f6f6]">
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                className="h-52 w-full object-cover"
              />
              <figcaption className="px-4 py-3 text-sm font-medium text-[#201f20]">
                {item.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Section 5: Pricing (4 full-width plan rows) */}
      <section aria-labelledby="pricing-heading" className="space-y-6">
        <h2 id="pricing-heading" className="text-2xl font-medium text-[#201f20]">
          Simple Plans &amp; Access
        </h2>
        <div className="space-y-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className="flex flex-col justify-between gap-4 rounded-lg bg-[#f7f6f6] p-6 md:flex-row md:items-center"
            >
              <div className="space-y-1">
                <div className="text-lg font-medium text-[#201f20]">{plan.name}</div>
                <p className="m-0 text-sm text-[#494949]">{plan.detail}</p>
              </div>
              <div className="flex items-center justify-between gap-6 md:justify-end">
                <span className="text-lg font-medium text-[#201f20]">{plan.price}</span>
                {plan.to.startsWith('#') ? (
                  <a
                    href={plan.to}
                    className="inline-flex min-h-11 items-center rounded-full bg-[#2e5bff] px-5 py-2 text-sm font-semibold text-[#fcfcfd] hover:bg-[#1e46d8]"
                  >
                    {plan.cta}
                  </a>
                ) : (
                  <Link
                    to={plan.to}
                    className="inline-flex min-h-11 items-center rounded-full bg-[#2e5bff] px-5 py-2 text-sm font-semibold text-[#fcfcfd] hover:bg-[#1e46d8]"
                  >
                    {plan.cta}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 6: Testimonials (3 rows, quote + author/role column) */}
      <section aria-labelledby="testimonials-heading" className="space-y-6">
        <h2 id="testimonials-heading" className="text-2xl font-medium text-[#201f20]">
          Across Hyderabad
        </h2>
        <div className="space-y-4">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="grid gap-4 rounded-lg bg-[#f7f6f6] p-6 md:grid-cols-[2fr_1fr] md:items-center"
            >
              <blockquote className="m-0 text-base text-[#201f20]">“{t.quote}”</blockquote>
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2e5bff] text-xs font-semibold text-[#fcfcfd]"
                >
                  {t.initials}
                </span>
                <div>
                  <div className="text-sm font-semibold text-[#201f20]">{t.name}</div>
                  <div className="text-xs text-[#606060]">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 7: Contact (form beside 3 channels) */}
      <section id="contact" aria-labelledby="contact-heading" className="space-y-6">
        <h2 id="contact-heading" className="text-2xl font-medium text-[#201f20]">
          Get in Touch
        </h2>
        <div className="grid gap-8 rounded-lg bg-[#f7f6f6] p-6 md:grid-cols-2 md:p-8">
          <form onSubmit={handleContactSubmit}>
            <Toast tone="success">{contactSent}</Toast>
            <Input
              label="Your name"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
            />
            <Input
              label="Email address"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              required
            />
            <div className="mb-4 flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-[#201f20]" htmlFor="contact-message">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={3}
                className="rounded-lg border border-[#e0e0df] bg-white p-3 text-base text-[#201f20]"
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                required
              />
            </div>
            <Button type="submit">Send Message</Button>
          </form>

          <div className="space-y-4">
            <h3 className="m-0 text-lg font-medium text-[#201f20]">Reach Our Team</h3>
            <div className="flex items-start gap-3 rounded-lg bg-white p-4">
              <Mail className="mt-0.5 h-5 w-5 text-[#2e5bff]" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-[#201f20]">Email Support</div>
                <div className="text-sm text-[#494949]">hello@surplusmarket.example</div>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg bg-white p-4">
              <MapPin className="mt-0.5 h-5 w-5 text-[#2e5bff]" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-[#201f20]">Hyderabad Hub</div>
                <div className="text-sm text-[#494949]">Gachibowli, Hyderabad, Telangana</div>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg bg-white p-4">
              <ShieldAlert className="mt-0.5 h-5 w-5 text-[#2e5bff]" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-[#201f20]">
                  Food Safety &amp; Grievance
                </div>
                <Link
                  className="text-sm font-semibold text-[#2e5bff] underline"
                  to="/legal/grievance"
                >
                  Contact Grievance Officer
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
