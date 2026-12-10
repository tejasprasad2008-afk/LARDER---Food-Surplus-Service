import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';

/**
 * Full-bleed scroll-scrubbed 3D food hero.
 * Uses a still poster image when prefers-reduced-motion is enabled,
 * and places a gradient scrim only behind the bottom text and glass CTAs.
 */
export function HeroVideoSection() {
  const trackRef = useRef(null);
  const videoRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;

    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    if (mq.matches) {
      return () => mq.removeEventListener?.('change', onChange);
    }

    let rafId = null;
    const updateFromScroll = () => {
      rafId = null;
      const track = trackRef.current;
      const video = videoRef.current;
      if (!track || !video) return;

      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));
      setProgress(raw);

      if (Number.isFinite(video.duration) && video.duration > 0) {
        const targetTime = raw * video.duration;
        if (Math.abs(video.currentTime - targetTime) > 0.015) {
          video.currentTime = targetTime;
        }
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    updateFromScroll();
    return () => {
      mq.removeEventListener?.('change', onChange);
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      ref={trackRef}
      aria-labelledby="hero-heading"
      className={`relative w-full bg-[#1C1917] ${
        reducedMotion ? 'min-h-[100svh]' : 'min-h-[185vh] md:min-h-[225vh]'
      }`}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#1C1917]">
        {reducedMotion ? (
          <img
            src="/video/surplus-hero-poster.jpg"
            alt="Fresh artisan sourdough, croissants, grilled paneer sandwich, and spiced millet bowl on limestone"
            className="h-full w-full object-cover"
          />
        ) : (
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            src="/video/surplus-hero.mp4"
            poster="/video/surplus-hero-poster.jpg"
            muted
            playsInline
            preload="metadata"
            aria-label="Scroll animation of fresh surplus bakery loaves, croissants, sandwiches, and millet bowls"
          />
        )}

        {/* Gradient scrim only behind the bottom text for WCAG AA contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[68%] bg-gradient-to-t from-[#1C1917]/95 via-[#1C1917]/65 to-transparent"
        />

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1280px] px-6 pb-24 md:px-10 md:pb-14">
          <div className="max-w-4xl space-y-5">
            <h1
              id="hero-heading"
              className="m-0 text-[42px] leading-[1.04] font-bold tracking-tight text-[#FFFFFF] sm:text-6xl lg:text-[82px]"
            >
              Good food, half the price, before closing time.
            </h1>

            <p className="m-0 max-w-2xl text-base leading-relaxed text-[#FFFFFF]/95 md:text-xl">
              Fresh surplus from bakeries, cafés and kitchens in Gachibowli, Madhapur, HITEC City
              and Banjara Hills.
            </p>

            <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center">
              <Link
                to="/browse"
                className="inline-flex min-h-[60px] w-full min-w-[200px] items-center justify-center gap-2.5 rounded-full border-[1.5px] border-[#FFFFFF] bg-[#14532D]/75 px-8 text-[20px] font-semibold text-[#FFFFFF] backdrop-blur-md transition-colors hover:bg-[#14532D] sm:w-auto"
              >
                Find deals
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                to="/auth?role=business"
                className="inline-flex min-h-[60px] w-full min-w-[200px] items-center justify-center gap-2.5 rounded-full border-[1.5px] border-[#FFFFFF] bg-[#1C1917]/65 px-8 text-[20px] font-semibold text-[#FFFFFF] backdrop-blur-md transition-colors hover:bg-[#FFFFFF] hover:text-[#1C1917] sm:w-auto"
              >
                List surplus
              </Link>
            </div>
          </div>

          {!reducedMotion ? (
            <div className="mt-6 hidden items-center justify-end md:flex">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#FFFFFF]/35 bg-[#1C1917]/75 px-4 py-2 text-sm font-medium text-[#FFFFFF] backdrop-blur-md">
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
                Scroll to explore · {Math.round(progress * 100)}%
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
