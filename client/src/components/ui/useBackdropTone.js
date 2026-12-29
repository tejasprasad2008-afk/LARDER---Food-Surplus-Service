import { useEffect, useState } from 'react';

/** 'dark' or 'light' for a CSS colour, or null when it is mostly see-through. */
export function toneOf(color) {
  const [r, g, b, a = 1] = (color.match(/[\d.]+/g) || []).map(Number);
  if (b === undefined || a < 0.5) return null;
  return 0.299 * r + 0.587 * g + 0.114 * b < 128 ? 'dark' : 'light';
}

function toneUnder(element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  if (!width || !document.elementsFromPoint) return 'light';
  for (const hit of document.elementsFromPoint(left + width / 2, top + height / 2)) {
    if (hit.closest('header')) continue;
    const tone = toneOf(window.getComputedStyle(hit).backgroundColor);
    if (tone) return tone;
  }
  return 'light';
}

/**
 * Tracks whether the page under an element is dark, so clear glass can flip its text.
 * Polled because the landing backgrounds keep sliding after scrolling stops.
 *
 * @param {import('react').RefObject<HTMLElement>} ref
 */
export function useBackdropTone(ref) {
  const [tone, setTone] = useState('light');

  useEffect(() => {
    const update = () => {
      if (ref.current) setTone(toneUnder(ref.current));
    };
    update();
    const timer = window.setInterval(update, 150);
    return () => window.clearInterval(timer);
  }, [ref]);

  return tone;
}
