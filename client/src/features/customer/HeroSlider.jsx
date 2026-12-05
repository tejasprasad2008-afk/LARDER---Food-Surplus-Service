import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import './HeroSlider.css';

// WCAG AA >= 4.5:1 contrast with white text
const SLIDES = [
  {
    id: 0,
    bg: '#8B2246',
    accent: '#FFD3DF',
    titleTop: 'Bakery & Café /',
    titleSub: 'Evening Surplus',
    spec: 'Croissant + Sourdough + Pastry',
    pills: ['Veg', 'Fresh today'],
    price: '₹99',
    originalPrice: '₹220',
    alt: 'Surplus bakery and smoothie bowl selection',
  },
  {
    id: 1,
    bg: '#8C3B14',
    accent: '#FFF4EA',
    titleTop: 'Tiffin & Bowls /',
    titleSub: 'Budget Picks',
    spec: 'Millet Bowl + Wrap + Curry',
    pills: ['Budget pick', 'Pickup today'],
    price: '₹85',
    originalPrice: '₹200',
    alt: 'Surplus wholesome tiffin and mango bowl selection',
  },
  {
    id: 2,
    bg: '#4E357A',
    accent: '#F3ECFF',
    titleTop: 'Patisserie /',
    titleSub: 'Last Call Deals',
    spec: 'Truffle Slice + Tart + Muffin',
    pills: ['Contains Egg', 'Last call'],
    price: '₹110',
    originalPrice: '₹240',
    alt: 'Surplus patisserie and ube bowl selection',
  },
];

/**
 * Split-word hero slider adapted for Local Surplus Marketplace (Hyderabad).
 * Uses CSS background-position sprite crops and Web Animations API with reduced-motion support.
 */
export function HeroSlider({ ctaTo = '/browse', ctaLabel = 'Browse Deals' }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const bowlsRef = useRef([]);
  const slide = SLIDES[activeIndex];

  const animateSlideChange = useCallback((prevIdx, nextIdx) => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const oldPair = bowlsRef.current.filter((el) => el?.dataset.slide === String(prevIdx));
    const newPair = bowlsRef.current.filter((el) => el?.dataset.slide === String(nextIdx));

    oldPair.forEach((el, i) => {
      if (typeof el.animate !== 'function') return;
      el.animate(
        [
          {
            transform: el.classList.contains('hero-bowl--big') ? 'rotate(-12deg)' : 'rotate(-8deg)',
            opacity: 1,
          },
          { transform: `translateY(-140px) rotate(${i === 0 ? -16 : -2}deg)`, opacity: 0 },
        ],
        { duration: 280, easing: 'cubic-bezier(0.4, 0, 1, 1)' }
      );
    });

    newPair.forEach((el, i) => {
      if (typeof el.animate !== 'function') return;
      const restRot = el.classList.contains('hero-bowl--big') ? '-12deg' : '-8deg';
      el.animate(
        [
          { transform: `translateY(180px) rotate(${i === 0 ? -2 : -20}deg)`, opacity: 0 },
          { transform: `rotate(${restRot})`, opacity: 1 },
        ],
        { duration: 750, delay: 120 + i * 30, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
    });
  }, []);

  const goToSlide = useCallback(
    (nextIdx) => {
      setActiveIndex((prev) => {
        if (prev === nextIdx) return prev;
        animateSlideChange(prev, nextIdx);
        return nextIdx;
      });
    },
    [animateSlideChange]
  );

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % SLIDES.length;
        animateSlideChange(prev, next);
        return next;
      });
    }, 3500);

    return () => window.clearInterval(timer);
  }, [animateSlideChange]);

  return (
    <section
      className="hero-slider"
      style={{ '--bc': slide.bg, '--hero-accent': slide.accent }}
      aria-label="Featured surplus food categories"
    >
      <div className="hero-bg" />

      <div className="hero-logo" aria-hidden="true">
        <svg viewBox="0 0 170 82" width="100%" height="100%" overflow="visible">
          <g stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" fill="none">
            <path d="M18 22 L11 15" />
            <path d="M33 13 L31 4" />
            <path d="M52 12 L56 3" />
            <path d="M70 17 L78 10" />
            <path d="M108 72 L101 79" />
            <path d="M128 70 L131 79" />
            <path d="M147 64 L155 70" />
          </g>
          <text
            x="4"
            y="58"
            fill="#ffffff"
            fontFamily="'Kaushan Script', cursive"
            fontSize="38"
            transform="rotate(-5 80 50)"
          >
            Surplus
          </text>
        </svg>
      </div>

      <div className="hero-dots" role="group" aria-label="Choose featured slide">
        {SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            className="hero-dot-btn"
            aria-label={`Slide ${idx + 1}: ${s.titleSub}`}
            aria-current={idx === activeIndex ? 'true' : undefined}
            onClick={() => goToSlide(idx)}
          >
            {idx + 1}
          </button>
        ))}
      </div>

      <div className="hero-stage">
        <div className="hero-frame">
          <div className="hero-word hero-word--1" aria-hidden="true">
            <i>Save</i>
          </div>
          <div className="hero-prods">
            {SLIDES.map((s, idx) => (
              <div key={s.id}>
                <div
                  ref={(el) => {
                    bowlsRef.current[idx * 2] = el;
                  }}
                  data-slide={idx}
                  className={`hero-bowl hero-bowl--small s${idx} ${idx === activeIndex ? 'on' : ''}`}
                  role="img"
                  aria-label={s.alt}
                />
                <div
                  ref={(el) => {
                    bowlsRef.current[idx * 2 + 1] = el;
                  }}
                  data-slide={idx}
                  className={`hero-bowl hero-bowl--big s${idx} ${idx === activeIndex ? 'on' : ''}`}
                  aria-hidden="true"
                />
              </div>
            ))}
          </div>
          <div className="hero-word hero-word--2" aria-hidden="true">
            <i>Food</i>
          </div>
        </div>
      </div>

      <p className="hero-para">
        We rescue freshly made surplus food from Hyderabad bakeries, cafés, and restaurants before
        closing — reducing waste and helping you eat well for less.
      </p>

      <div className="hero-info">
        <h2 className="hero-name">
          {slide.titleTop} {slide.titleSub}
        </h2>
        <p className="hero-spec">{slide.spec}</p>
        <div className="hero-pills">
          {slide.pills.map((pill) => (
            <span key={pill} className="hero-pill">
              {pill}
            </span>
          ))}
        </div>
      </div>

      <div className="hero-buy">
        <div>
          <span className="hero-price">{slide.price}</span>{' '}
          <span className="hero-price-orig">{slide.originalPrice}</span>
        </div>
        <Link className="hero-cta" to={ctaTo}>
          {ctaLabel}
        </Link>
      </div>
    </section>
  );
}
