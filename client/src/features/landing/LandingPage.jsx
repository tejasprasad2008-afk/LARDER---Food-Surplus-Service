import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { getDevSeedListings } from '../../data/devSeedListings.js';
import { useCountdownNow } from '../../hooks/useCountdownNow.js';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { ListingCard } from '../customer/ListingCard.jsx';
import { HeroVideoSection } from './HeroVideoSection.jsx';

const CATEGORY_SHOWCASE = [
  {
    id: 'bread',
    src: '/images/gallery-1.jpg',
    alt: 'Sliced artisan sourdough loaf and rosemary garlic focaccia on ceramic plate',
    label: 'Bread & Loaves',
    note: 'Sourdough, focaccia, and daily loaves',
  },
  {
    id: 'pastry',
    src: '/images/gallery-2.jpg',
    alt: 'Flaky croissants, pain au chocolat, and pistachio buns on stoneware dish',
    label: 'Pastries',
    note: 'Croissants, Danish, and morning buns',
  },
  {
    id: 'cake',
    src: '/images/gallery-3.jpg',
    alt: 'Dark chocolate truffle cake slice and fresh berry tart on ceramic plate',
    label: 'Cakes & Tarts',
    note: 'Slices, tarts, and evening desserts',
  },
  {
    id: 'sandwich',
    src: '/images/gallery-4.jpg',
    alt: 'Toasted sourdough sandwiches with grilled paneer, pesto, and crisp greens',
    label: 'Sandwiches',
    note: 'Pressed paninis, wraps, and club loaves',
  },
  {
    id: 'meal',
    src: '/images/gallery-5.jpg',
    alt: 'Warm spiced golden millet and cashew bowl in a matte slate-blue bowl',
    label: 'Meals & Bowls',
    note: 'Warm millet bowls and tiffin plates',
  },
  {
    id: 'other',
    src: '/images/gallery-6.jpg',
    alt: 'Closing-time café pack with kraft bakery box, wrapped sandwich, and iced coffee',
    label: 'Café Combos',
    note: 'Curated closing-time boxes and brews',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Browse nearby',
    body: 'See fresh surplus from bakeries and kitchens near you, with clear diet tags, allergens, and closing times.',
  },
  {
    num: '02',
    title: 'Reserve your box',
    body: 'Lock the current price with one tap and receive a 6-character pickup code and QR pass.',
  },
  {
    num: '03',
    title: 'Collect & pay at counter',
    body: 'Show your code at the kitchen before closing, pay at the counter, and enjoy fresh food for less.',
  },
];

/**
 * Landing page for signed-out visitors:
 * 1. Scroll-scrubbed food hero
 * 2. Live deal cards
 * 3. How it works (3 steps)
 * 4. Food categories with large photos
 * 5. For kitchens
 * 6. Contact
 */
export function LandingPage() {
  const nowMs = useCountdownNow();
  const [deals, setDeals] = useState([]);
  const [mealsRescued, setMealsRescued] = useState(0);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/listings?lat=17.4483&lng=78.3489&limit=3')
      .then((data) => {
        if (!active) return;
        const apiDeals = data.listings || [];
        setDeals(apiDeals.length > 0 ? apiDeals : getDevSeedListings().slice(0, 3));
        setMealsRescued(Number(data.mealsRescued || 0));
      })
      .catch(() => {
        if (!active) return;
        setDeals(getDevSeedListings().slice(0, 3));
      });
    return () => {
      active = false;
    };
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
      <HeroVideoSection />

      {/* Live deals */}
      <section aria-labelledby="live-deals-heading" className="w-full bg-[#FFFFFF] py-14 md:py-24">
        <div className="mx-auto max-w-[1280px] space-y-10 px-6 md:px-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="space-y-3">
              <h2
                id="live-deals-heading"
                className="m-0 text-[28px] leading-tight font-bold tracking-tight text-[#1C1917] md:text-[48px]"
              >
                Available before closing
              </h2>
              <p className="m-0 max-w-2xl text-base text-[#57534e] md:text-lg">
                Prices drop steadily as pickup closes. Every listing shows the kitchen&apos;s FSSAI
                number and baking time.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {mealsRescued > 0 ? (
                <span className="rounded-full bg-[#F3F6F1] px-4 py-2 text-base font-semibold text-[#14532D]">
                  {mealsRescued} meals rescued
                </span>
              ) : null}
              <Link
                to="/browse"
                className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-[#F2A10B] px-6 text-[17px] font-semibold text-[#1C1917] transition-colors hover:bg-[#d98e07]"
              >
                Browse all deals
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {deals.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {deals.map((item) => (
                <ListingCard key={item.id} listing={item} nowMs={nowMs} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-[#F3F6F1] p-8 text-center">
              <p className="m-0 text-base text-[#1C1917] md:text-lg">
                Kitchens publish closing-time deals every afternoon across Hyderabad.
              </p>
              <Link
                to="/browse"
                className="mt-4 inline-flex min-h-[52px] items-center rounded-full bg-[#14532D] px-6 text-[17px] font-semibold text-[#FFFFFF]"
              >
                Check nearby areas
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="w-full bg-[#F3F6F1] py-14 md:py-24">
        <div className="mx-auto max-w-[1280px] space-y-12 px-6 md:px-10">
          <div className="max-w-2xl space-y-3">
            <h2
              id="how-heading"
              className="m-0 text-[28px] leading-tight font-bold tracking-tight text-[#1C1917] md:text-[48px]"
            >
              How Larder works
            </h2>
            <p className="m-0 text-base text-[#57534e] md:text-lg">
              Good food stays on plates instead of going to waste.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.num} className="rounded-2xl bg-[#FFFFFF] p-8 shadow-xs">
                <div className="text-2xl font-bold text-[#14532D]">{step.num}</div>
                <h3 className="mt-4 mb-2 text-2xl font-bold text-[#1C1917]">{step.title}</h3>
                <p className="m-0 text-base leading-relaxed text-[#57534e]">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Food categories */}
      <section aria-labelledby="categories-heading" className="w-full bg-[#FFFFFF] py-14 md:py-24">
        <div className="mx-auto max-w-[1280px] space-y-10 px-6 md:px-10">
          <div className="space-y-3">
            <h2
              id="categories-heading"
              className="m-0 text-[28px] leading-tight font-bold tracking-tight text-[#1C1917] md:text-[48px]"
            >
              What you can rescue
            </h2>
            <p className="m-0 max-w-2xl text-base text-[#57534e] md:text-lg">
              Pick a category to see what local kitchens have left today.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_SHOWCASE.map((item) => (
              <Link
                key={item.label}
                to={`/browse?category=${item.id}`}
                className="group block overflow-hidden rounded-2xl border border-[#dce3d8] bg-[#FFFFFF] no-underline transition-shadow hover:shadow-md"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F3F6F1]">
                  <img
                    src={item.src}
                    alt={item.alt}
                    width={400}
                    height={300}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5">
                  <div className="text-xl font-bold text-[#1C1917] group-hover:text-[#14532D]">
                    {item.label}
                  </div>
                  <p className="mt-1 mb-0 text-base text-[#57534e]">{item.note}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Section for kitchens */}
      <section aria-labelledby="kitchens-heading" className="w-full bg-[#14532D] py-14 md:py-24">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-6 md:grid-cols-12 md:items-center md:px-10">
          <div className="space-y-4 md:col-span-8">
            <h2
              id="kitchens-heading"
              className="m-0 text-[28px] leading-tight font-bold tracking-tight text-[#FFFFFF] md:text-[48px]"
            >
              Run a bakery, café or kitchen in Hyderabad?
            </h2>
            <p className="m-0 max-w-2xl text-base leading-relaxed text-[#FFFFFF]/90 md:text-lg">
              Publish leftover loaves, pastries and meal bowls in under 30 seconds from your phone.
              Repeat yesterday&apos;s batch in two taps, verify pickups with a 6-character code, and
              track recovered revenue and waste avoided.
            </p>
          </div>
          <div className="flex md:col-span-4 md:justify-end">
            <Link
              to="/auth?role=business"
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#F2A10B] px-8 text-[18px] font-semibold text-[#1C1917] transition-colors hover:bg-[#d98e07] md:w-auto"
            >
              List your kitchen
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="w-full bg-[#F3F6F1] py-14 md:py-24"
      >
        <div className="mx-auto grid max-w-[1280px] gap-12 px-6 md:px-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-3">
              <h2
                id="contact-heading"
                className="m-0 text-[28px] leading-tight font-bold tracking-tight text-[#1C1917] md:text-[44px]"
              >
                Get in touch
              </h2>
              <p className="m-0 text-base leading-relaxed text-[#57534e]">
                Questions about kitchen onboarding, FSSAI verification, or surplus pickup? Write to
                our Hyderabad team.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-4 rounded-2xl bg-[#FFFFFF] p-5">
                <Mail className="mt-1 h-5 w-5 shrink-0 text-[#14532D]" aria-hidden="true" />
                <div>
                  <div className="text-base font-semibold text-[#1C1917]">Email support</div>
                  <div className="text-base text-[#57534e]">hello@larder.example</div>
                </div>
              </div>
              <div className="flex items-start gap-4 rounded-2xl bg-[#FFFFFF] p-5">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#14532D]" aria-hidden="true" />
                <div>
                  <div className="text-base font-semibold text-[#1C1917]">Hyderabad hub</div>
                  <div className="text-base text-[#57534e]">Gachibowli, Hyderabad, Telangana</div>
                </div>
              </div>
              <div className="flex items-start gap-4 rounded-2xl bg-[#FFFFFF] p-5">
                <ShieldAlert className="mt-1 h-5 w-5 shrink-0 text-[#14532D]" aria-hidden="true" />
                <div>
                  <div className="text-base font-semibold text-[#1C1917]">
                    Food safety &amp; grievance
                  </div>
                  <Link
                    className="text-base font-semibold text-[#14532D] underline"
                    to="/legal/grievance"
                  >
                    Contact Grievance Officer
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFFFFF] p-6 shadow-xs md:p-10 lg:col-span-7">
            <form onSubmit={handleContactSubmit} className="space-y-3">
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
                <label className="text-sm font-semibold text-[#1C1917]" htmlFor="contact-message">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  className="rounded-xl border border-[#dce3d8] bg-[#FFFFFF] p-3.5 text-base text-[#1C1917]"
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                  required
                />
              </div>
              <Button type="submit">Send message</Button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
