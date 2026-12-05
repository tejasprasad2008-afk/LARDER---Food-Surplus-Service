import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Leaf, MapPin, ShieldCheck, Sparkles, Store } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';
import { Card } from '../../components/ui/Card.jsx';
import { HeroSlider } from '../customer/HeroSlider.jsx';

/**
 * Main landing page showcasing our mission, HeroSlider, What We Do, and Our Services.
 */
export function LandingPage() {
  const [mealsRescued, setMealsRescued] = useState(0);

  useEffect(() => {
    apiRequest('/listings?lat=17.4483&lng=78.3489&limit=1')
      .then((data) => setMealsRescued(data.mealsRescued || 0))
      .catch(() => {});
  }, []);

  return (
    <div className="flex flex-col gap-10">
      <HeroSlider ctaTo="/auth" ctaLabel="Sign in / Get Started" />

      <div
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-950"
        role="region"
        aria-label="Community impact"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="text-base font-extrabold">
              {mealsRescued} meals rescued in Hyderabad
            </div>
            <div className="text-sm text-emerald-900">
              Reduce food waste, and help people get good food cheaply.
            </div>
          </div>
        </div>
        <Link
          to="/browse"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
        >
          Explore Live Deals
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <section aria-labelledby="what-we-do-heading">
        <div className="mb-5">
          <h1
            id="what-we-do-heading"
            className="text-2xl font-extrabold text-slate-900 sm:text-3xl"
          >
            What We Do
          </h1>
          <p className="mt-1 text-slate-600">
            Connecting Hyderabad bakeries, cafés, and restaurants with diners before closing time.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <Card>
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Store className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">End-of-Day Surplus</h2>
            <p className="mt-2 text-sm text-slate-600">
              Local kitchens list fresh unsold bread, pastries, meals, and cakes before closing
              instead of throwing them away.
            </p>
          </Card>

          <Card>
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Smart Dropping Prices</h2>
            <p className="mt-2 text-sm text-slate-600">
              Prices drop linearly as the pickup window closes, helping students and families get
              great food at affordable prices.
            </p>
          </Card>

          <Card>
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Verified &amp; Transparent</h2>
            <p className="mt-2 text-sm text-slate-600">
              Every partner displays their 14-digit FSSAI licence number, diet type, allergens, and
              exact best-before window.
            </p>
          </Card>
        </div>
      </section>

      <section aria-labelledby="services-heading">
        <h2 id="services-heading" className="mb-5 text-2xl font-extrabold text-slate-900">
          Our Services
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                For Customers
              </div>
              <h3 className="text-xl font-bold text-slate-900">Discover &amp; Reserve Nearby</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>• Check your area (defaulting to Gachibowli) and see nearby restaurants.</li>
                <li>• Filter by Veg / Egg / Non-Veg, category, and Budget picks.</li>
                <li>• Reserve in one tap and collect at the counter with your QR pickup code.</li>
              </ul>
            </div>
            <div className="mt-5">
              <Link
                to="/location"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-900 hover:bg-slate-50"
              >
                Check nearby restaurants
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Card>

          <Card className="flex flex-col justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                For Food Businesses
              </div>
              <h3 className="text-xl font-bold text-slate-900">List Surplus in 30 Seconds</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>• Publish surplus items fast with saved templates or Gemini photo draft.</li>
                <li>
                  • Manage live quantities, repeat yesterday&apos;s listing, and verify pickups.
                </li>
                <li>• Track revenue, sell-through rate, and food waste avoided.</li>
              </ul>
            </div>
            <div className="mt-5">
              <Link
                to="/auth"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
              >
                Join as a business
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
