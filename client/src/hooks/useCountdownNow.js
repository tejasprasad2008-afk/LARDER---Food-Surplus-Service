import { useEffect, useState } from 'react';

/**
 * Single shared ticking timestamp hook for the entire page.
 * Pauses automatically when the browser tab is hidden.
 * @param {number} [intervalMs=1000]
 * @returns {number} Current epoch milliseconds.
 */
export function useCountdownNow(intervalMs = 1000) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let timerId = null;

    const start = () => {
      if (timerId !== null || document.hidden) return;
      setNowMs(Date.now());
      timerId = window.setInterval(() => {
        setNowMs(Date.now());
      }, intervalMs);
    };

    const stop = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const handleVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    start();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [intervalMs]);

  return nowMs;
}
