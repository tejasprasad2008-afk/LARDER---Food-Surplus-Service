import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../services/apiClient.js';
import { Card } from '../../components/ui/Card.jsx';
import { HeroSlider } from '../customer/HeroSlider.jsx';

/**
 * Main landing page explaining what Local Surplus Marketplace does,
 * our services for customers and businesses, and routing into Sign In or Browse.
 */
export function LandingPage() {
  const [mealsRescued, setMealsRescued] = useState(0);

  useEffect(() => {
    apiRequest('/listings?lat=17.4483&lng=78.3489&limit=1')
      .then((data) => setMealsRescued(data.mealsRescued || 0))
      .catch(() => {});
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <HeroSlider ctaTo="/auth" ctaLabel="Sign in / Get Started" />

      <div className="impact-strip" role="region" aria-label="Community impact">
        🌱 <strong>{mealsRescued}</strong> meals rescued in Hyderabad · Reduce food waste, and help
        people get good food cheaply.
      </div>

      <section aria-labelledby="what-we-do-heading">
        <h1 id="what-we-do-heading">What We Do</h1>
        <div className="biz-grid-3">
          <Card>
            <h2>End-of-Day Surplus</h2>
            <p>
              Local bakeries, cafés, and restaurants in Hyderabad list fresh unsold food before
              closing instead of throwing it away.
            </p>
          </Card>
          <Card>
            <h2>Smart Dropping Prices</h2>
            <p>
              Prices drop linearly as pickup closing approaches, so customers get quality meals at
              budget-friendly prices.
            </p>
          </Card>
          <Card>
            <h2>Verified &amp; Transparent</h2>
            <p>
              Every partner displays their 14-digit FSSAI licence number, allergens, diet type, and
              exact pickup window.
            </p>
          </Card>
        </div>
      </section>

      <section aria-labelledby="services-heading">
        <h2 id="services-heading">Our Services</h2>
        <div className="biz-grid-2">
          <Card>
            <h3>For Customers</h3>
            <ul>
              <li>Check your area (defaulting to Gachibowli) and discover nearby deals.</li>
              <li>Filter by Veg / Egg / Non-Veg, category, and Budget picks.</li>
              <li>Reserve in one tap and collect at the counter with a QR pickup code.</li>
            </ul>
            <p>
              <Link to="/location">Check nearby restaurants →</Link>
            </p>
          </Card>
          <Card>
            <h3>For Bakeries, Cafés &amp; Restaurants</h3>
            <ul>
              <li>
                Publish surplus listings in under 30 seconds with templates or AI photo draft.
              </li>
              <li>
                Manage live quantities, repeat yesterday&apos;s listing, and verify pickup codes.
              </li>
              <li>Track revenue, sell-through rate, and food waste avoided.</li>
            </ul>
            <p>
              <Link to="/auth">Join as a business →</Link>
            </p>
          </Card>
        </div>
      </section>
    </div>
  );
}
