import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';

/**
 * Full-bleed scroll-scrubbed 3D exploded-view video hero in the Gelato Lab studio aesthetic.
 * Scrubs video.currentTime smoothly with scroll progress and respects prefers-reduced-motion.
 */
export function HeroVideoSection() {
  const trackRef = useRef(null);
  const videoRef = useRef(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced) return undefined;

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
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const showExplodedCallouts = progress > 0.22 && progress < 0.82;

  return (
    <section
      ref={trackRef}
      aria-labelledby="hero-heading"
      className="relative min-h-[200vh] w-full bg-[#141314] md:min-h-[250vh]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#141314]">
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          src="/video/surplus-hero.mp4"
          poster="/video/surplus-hero-poster.jpg"
          muted
          playsInline
          preload="auto"
          aria-label="3D exploded-view animation of surplus bakery breads, croissants, sandwiches, and millet bowls"
        />

        {/* Subtle editorial gradient scrim for WCAG AA contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141314]/85 via-[#141314]/20 to-[#141314]/35"
        />

        {/* Editorial left callout (matches reference studio layout) */}
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1360px] flex-col justify-end px-6 pb-10 md:px-10 md:pb-14">
          <div className="mb-6 max-w-md space-y-3">
            <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.2em] text-[#fcfcfd]/85 uppercase">
              <span className="inline-block h-px w-8 bg-[#fcfcfd]/60" />
              Hyderabad · Closing-Time Surplus
            </div>
            <p className="m-0 text-sm font-semibold tracking-wider text-[#fcfcfd]/95 uppercase">
              Artisan Breads / Tiffin Bowls / Café Packs
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/location"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#fcfcfd]/80 bg-[#141314]/70 px-6 py-2 text-xs font-bold tracking-widest text-[#fcfcfd] uppercase backdrop-blur-xs transition-colors hover:bg-[#fcfcfd] hover:text-[#141314]"
              >
                Find Deals
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/auth"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#2e5bff] px-6 py-2 text-xs font-bold tracking-widest text-[#fcfcfd] uppercase transition-colors hover:bg-[#1e46d8]"
              >
                List Surplus
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1
              id="hero-heading"
              className="m-0 text-4xl leading-none font-bold tracking-[0.06em] text-[#fcfcfd] uppercase sm:text-6xl md:text-7xl"
            >
              SURPLUS LAB
            </h1>

            <div className="flex items-center gap-3 rounded-full border border-[#fcfcfd]/25 bg-[#141314]/75 px-4 py-2 text-xs font-medium text-[#fcfcfd] backdrop-blur-xs">
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Scroll to explore · {Math.round(progress * 100)}%</span>
            </div>
          </div>
        </div>

        {/* Exploded-view floating annotation (appears mid-scroll) */}
        <div
          className={`pointer-events-none absolute top-24 right-6 max-w-xs rounded-xl border border-[#fcfcfd]/25 bg-[#141314]/80 p-4 text-xs text-[#fcfcfd] backdrop-blur-md transition-opacity duration-300 md:right-10 ${
            showExplodedCallouts ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="font-bold tracking-wider text-[#8fa8ff] uppercase">
            3D Surplus Breakdown
          </div>
          <p className="mt-1 mb-0 leading-relaxed text-[#fcfcfd]/90">
            Freshly baked sourdough, flaky croissants, grilled paneer sandwiches, and millet bowls —
            verified by 14-digit FSSAI kitchens before closing.
          </p>
        </div>
      </div>
    </section>
  );
}
