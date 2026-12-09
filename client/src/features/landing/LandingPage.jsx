import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { HeroVideoSection } from './HeroVideoSection.jsx';

const GALLERY_ITEMS = [
  {
    src: '/images/gallery-1.jpg',
    alt: 'Sliced artisan sourdough loaf and rosemary garlic focaccia on ceramic plate',
    label: 'Bread & Loaves',
  },
  {
    src: '/images/gallery-2.jpg',
    alt: 'Flaky croissants, pain au chocolat, and pistachio buns on stoneware dish',
    label: 'Pastries',
  },
  {
    src: '/images/gallery-3.jpg',
    alt: 'Dark chocolate truffle cake slice and fresh berry tart on ceramic plate',
    label: 'Cakes',
  },
  {
    src: '/images/gallery-4.jpg',
    alt: 'Toasted sourdough sandwiches with grilled paneer, pesto, and crisp greens',
    label: 'Sandwiches',
  },
  {
    src: '/images/gallery-5.jpg',
    alt: 'Warm spiced golden millet and cashew bowl in a matte slate-blue bowl',
    label: 'Meals & Bowls',
  },
  {
    src: '/images/gallery-6.jpg',
    alt: 'Closing-time café pack with kraft bakery box, wrapped sandwich, and iced coffee',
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
 * 8-section landing page for Larder: full-bleed 3D hero + warm editorial studio sections.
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
    <div className="w-full">
      {/* Section 2: Full-bleed Scroll-scrubbed 3D Exploded-View Video Hero */}
      <HeroVideoSection />

      {/* Trust & Key Metrics Ledger */}
      <section
        aria-label="Marketplace trust and key metrics"
        className="w-full bg-[#ffffff] py-20 md:py-24"
      >
        <div className="mx-auto max-w-[1360px] px-6 md:px-12">
          <div className="grid gap-12 border-b border-[#e6e2dc] pb-14 lg:grid-cols-12 lg:items-end">
            <p className="m-0 max-w-md text-sm leading-relaxed text-[#494949] lg:col-span-4">
              Trusted by local Hyderabad bakeries, cafés, and kitchens. Every listing discloses the
              seller&apos;s 14-digit FSSAI registration and live pickup window.
            </p>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
              <div className="border-l border-[#e6e2dc] pl-5">
                <div className="text-4xl font-normal tracking-tight text-[#201f20]">
                  {mealsRescued}
                </div>
                <div className="mt-1 text-xs tracking-wider text-[#606060] uppercase">
                  Meals rescued
                </div>
              </div>
              <div className="border-l border-[#e6e2dc] pl-5">
                <div className="text-4xl font-normal tracking-tight text-[#201f20]">8</div>
                <div className="mt-1 text-xs tracking-wider text-[#606060] uppercase">
                  Seeded kitchens
                </div>
              </div>
              <div className="border-l border-[#e6e2dc] pl-5">
                <div className="text-4xl font-normal tracking-tight text-[#201f20]">&lt; 30s</div>
                <div className="mt-1 text-xs tracking-wider text-[#606060] uppercase">
                  Listing flow
                </div>
              </div>
              <div className="border-l border-[#e6e2dc] pl-5">
                <div className="text-4xl font-normal tracking-tight text-[#201f20]">100%</div>
                <div className="mt-1 text-xs tracking-wider text-[#606060] uppercase">
                  FSSAI disclosed
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: About (Editorial 12-column split) */}
      <section aria-labelledby="about-heading" className="w-full bg-[#ffffff] pb-24 md:pb-32">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-6 md:px-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2
              id="about-heading"
              className="m-0 text-xs font-semibold tracking-[0.18em] text-[#2e5bff] uppercase"
            >
              What We Do
            </h2>
          </div>
          <div className="space-y-10 lg:col-span-8">
            <p className="m-0 text-2xl leading-snug font-normal tracking-tight text-[#201f20] md:text-4xl">
              Every evening, bakeries and cafés in Gachibowli, Madhapur, HITEC City, and Banjara
              Hills have fresh unsold food left at closing.
            </p>
            <div className="grid gap-8 border-t border-[#e6e2dc] pt-8 text-base leading-relaxed text-[#494949] md:grid-cols-2">
              <p className="m-0">
                Instead of discarding edible bread, pastries, sandwiches, and tiffin bowls, verified
                kitchens publish surplus quantities in under 30 seconds. Prices drop linearly toward
                a floor price as the pickup window closes.
              </p>
              <p className="m-0">
                Customers check their neighbourhood (defaulting to Gachibowli), filter by diet type
                or budget, reserve atomically without overselling, and collect at the counter with a
                6-character QR pickup code.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Gallery (Minimal warm stone band, clean editorial frames) */}
      <section aria-labelledby="gallery-heading" className="w-full bg-[#faf8f5] py-24 md:py-32">
        <div className="mx-auto max-w-[1360px] space-y-12 px-6 md:px-12">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e6e2dc] pb-6">
            <h2
              id="gallery-heading"
              className="m-0 text-2xl font-normal tracking-tight text-[#201f20] md:text-3xl"
            >
              What You Can Rescue
            </h2>
            <span className="text-xs tracking-widest text-[#606060] uppercase">
              Daily Closing Categories
            </span>
          </div>
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {GALLERY_ITEMS.map((item) => (
              <figure key={item.label} className="group m-0">
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-[#efeae2]">
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <figcaption className="mt-4 flex items-center justify-between text-sm font-medium text-[#201f20]">
                  <span>{item.label}</span>
                  <span className="text-xs text-[#606060]">Pickup before close</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Pricing (Minimal hairline-separated editorial ledger) */}
      <section aria-labelledby="pricing-heading" className="w-full bg-[#ffffff] py-24 md:py-32">
        <div className="mx-auto max-w-[1360px] space-y-12 px-6 md:px-12">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e6e2dc] pb-6">
            <h2
              id="pricing-heading"
              className="m-0 text-2xl font-normal tracking-tight text-[#201f20] md:text-3xl"
            >
              Simple Plans &amp; Access
            </h2>
            <span className="text-xs tracking-widest text-[#606060] uppercase">
              Zero Listing Fees for MVP
            </span>
          </div>
          <div className="divide-y divide-[#e6e2dc] border-b border-[#e6e2dc]">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className="flex flex-col justify-between gap-6 py-7 md:flex-row md:items-center"
              >
                <div className="max-w-xl space-y-1.5">
                  <div className="text-lg font-medium text-[#201f20]">{plan.name}</div>
                  <p className="m-0 text-sm leading-relaxed text-[#494949]">{plan.detail}</p>
                </div>
                <div className="flex items-center justify-between gap-8 md:justify-end">
                  <span className="text-base font-medium text-[#201f20]">{plan.price}</span>
                  {plan.to.startsWith('#') ? (
                    <a
                      href={plan.to}
                      className="inline-flex min-h-11 items-center rounded-full border border-[#201f20] px-6 py-2 text-xs font-semibold tracking-wider text-[#201f20] uppercase transition-colors hover:bg-[#201f20] hover:text-[#fcfcfd]"
                    >
                      {plan.cta}
                    </a>
                  ) : (
                    <Link
                      to={plan.to}
                      className="inline-flex min-h-11 items-center rounded-full bg-[#2e5bff] px-6 py-2 text-xs font-semibold tracking-wider text-[#fcfcfd] uppercase transition-colors hover:bg-[#1e46d8]"
                    >
                      {plan.cta}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Testimonials (Spacious 3-column editorial quotes) */}
      <section
        aria-labelledby="testimonials-heading"
        className="w-full bg-[#faf8f5] py-24 md:py-32"
      >
        <div className="mx-auto max-w-[1360px] space-y-12 px-6 md:px-12">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e6e2dc] pb-6">
            <h2
              id="testimonials-heading"
              className="m-0 text-2xl font-normal tracking-tight text-[#201f20] md:text-3xl"
            >
              Across Hyderabad
            </h2>
            <span className="text-xs tracking-widest text-[#606060] uppercase">
              Seeded Community Voices
            </span>
          </div>
          <div className="grid gap-10 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="flex flex-col justify-between gap-8 border-t border-[#e6e2dc] pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8"
              >
                <blockquote className="m-0 text-base leading-relaxed text-[#201f20]">
                  “{t.quote}”
                </blockquote>
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d6d1c9] bg-[#ffffff] text-xs font-semibold text-[#201f20]"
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
        </div>
      </section>

      {/* Section 7: Contact (Minimal 12-column editorial split) */}
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="w-full bg-[#ffffff] py-24 md:py-32"
      >
        <div className="mx-auto grid max-w-[1360px] gap-14 px-6 md:px-12 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-5">
            <div className="space-y-3">
              <h2
                id="contact-heading"
                className="m-0 text-2xl font-normal tracking-tight text-[#201f20] md:text-3xl"
              >
                Get in Touch
              </h2>
              <p className="m-0 text-sm leading-relaxed text-[#494949]">
                Questions about onboarding your bakery, FSSAI verification, or surplus pickup in
                Hyderabad? Reach our team directly.
              </p>
            </div>

            <div className="divide-y divide-[#e6e2dc] border-y border-[#e6e2dc]">
              <div className="flex items-start gap-4 py-5">
                <Mail className="mt-0.5 h-5 w-5 text-[#2e5bff]" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[#201f20]">Email Support</div>
                  <div className="text-sm text-[#494949]">hello@surplusmarket.example</div>
                </div>
              </div>
              <div className="flex items-start gap-4 py-5">
                <MapPin className="mt-0.5 h-5 w-5 text-[#2e5bff]" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[#201f20]">Hyderabad Hub</div>
                  <div className="text-sm text-[#494949]">Gachibowli, Hyderabad, Telangana</div>
                </div>
              </div>
              <div className="flex items-start gap-4 py-5">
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

          <div className="rounded-lg bg-[#faf8f5] p-6 md:p-10 lg:col-span-7">
            <form onSubmit={handleContactSubmit} className="space-y-2">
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
                  rows={4}
                  className="rounded-lg border border-[#e6e2dc] bg-[#ffffff] p-3 text-base text-[#201f20]"
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                  required
                />
              </div>
              <Button type="submit">Send Message</Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
