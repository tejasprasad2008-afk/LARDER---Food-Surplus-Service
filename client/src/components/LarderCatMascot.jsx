import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const FRAMES = [
  '/mascot/cat-1.png', // 0: sit idle
  '/mascot/cat-2.png', // 1: sit blink
  '/mascot/cat-3.png', // 2: walk step A
  '/mascot/cat-4.png', // 3: walk step B (croissant)
  '/mascot/cat-5.png', // 4: fly / float
  '/mascot/cat-6.png', // 5: steal bread
  '/mascot/cat-7.png', // 6: eat bread + crumbs
  '/mascot/cat-8.png', // 7: smile + crumbs + wriggle
];

/**
 * Interactive 8-bit Larder chef cat mascot.
 * Sits, walks along the bottom edge, floats/flies, steals sourdough, eats with crumbs,
 * and wriggles them off. Respects prefers-reduced-motion.
 */
export function LarderCatMascot() {
  const [dismissed, setDismissed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  );
  const [mode, setMode] = useState('sit'); // sit | walk | fly | steal | eat | wriggle
  const [frameIdx, setFrameIdx] = useState(0);
  const [xPercent, setXPercent] = useState(84);
  const xRef = useRef(84);
  const [yOffset, setYOffset] = useState(0);
  const [facingLeft, setFacingLeft] = useState(false);
  const [snackTrigger, setSnackTrigger] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Frame cycling per mode
  useEffect(() => {
    if (dismissed || reducedMotion) {
      setFrameIdx(0);
      return undefined;
    }

    if (mode === 'sit') {
      setFrameIdx(0);
      const t = window.setInterval(() => {
        setFrameIdx((f) => (f === 0 ? 1 : 0));
      }, 900);
      return () => window.clearInterval(t);
    }

    if (mode === 'walk') {
      setFrameIdx(2);
      const t = window.setInterval(() => {
        setFrameIdx((f) => (f === 2 ? 3 : 2));
      }, 240);
      return () => window.clearInterval(t);
    }

    if (mode === 'fly') {
      setFrameIdx(4);
      return undefined;
    }
    if (mode === 'steal') {
      setFrameIdx(5);
      return undefined;
    }
    if (mode === 'eat') {
      setFrameIdx(6);
      return undefined;
    }
    if (mode === 'wriggle') {
      setFrameIdx(7);
      return undefined;
    }
    return undefined;
  }, [mode, dismissed, reducedMotion]);

  // Autonomous behavior state machine
  useEffect(() => {
    if (dismissed || reducedMotion) return undefined;

    let cancelled = false;
    const timers = [];
    const wait = (ms, fn) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(id);
    };

    const runCycle = () => {
      // Sit calmly for a bit
      setMode('sit');
      setYOffset(0);

      wait(3800, () => {
        // Walk across to a random spot
        const target = Math.floor(14 + Math.random() * 72);
        setFacingLeft(target < xRef.current);
        xRef.current = target;
        setMode('walk');
        setXPercent(target);

        wait(2400, () => {
          // Sometimes fly, sometimes steal & eat bread
          if (Math.random() < 0.45) {
            const flyTarget = Math.floor(16 + Math.random() * 68);
            setFacingLeft(flyTarget < xRef.current);
            xRef.current = flyTarget;
            setMode('fly');
            setYOffset(-120);
            setXPercent(flyTarget);

            wait(2200, () => {
              setYOffset(0);
              runCycle();
            });
          } else {
            setMode('steal');
            wait(1200, () => {
              setMode('eat');
              wait(1800, () => {
                setMode('wriggle');
                wait(1500, () => {
                  runCycle();
                });
              });
            });
          }
        });
      });
    };

    if (snackTrigger > 0) {
      setYOffset(0);
      setMode('steal');
      wait(950, () => {
        setMode('eat');
        wait(1700, () => {
          setMode('wriggle');
          wait(1500, () => {
            runCycle();
          });
        });
      });
    } else {
      runCycle();
    }

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [dismissed, reducedMotion, snackTrigger]);

  if (dismissed) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[68px] z-30 h-0 md:bottom-4"
      aria-hidden="false"
    >
      <div
        className="group pointer-events-auto relative inline-block transition-all duration-[2200ms] ease-in-out"
        style={{
          left: `${xPercent}%`,
          transform: `translate(-50%, ${yOffset - 88}px)`,
        }}
      >
        <button
          type="button"
          onClick={() => setSnackTrigger((n) => n + 1)}
          aria-label="Larder chef cat mascot — tap for a bread snack"
          title="Tap me!"
          className="relative flex h-[88px] w-[76px] cursor-pointer items-end justify-center border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-[#F2A10B]"
        >
          <img
            src={FRAMES[frameIdx]}
            alt="8-bit ginger chef cat wearing a Larder apron"
            width={74}
            height={92}
            className={`h-[88px] w-auto select-none ${mode === 'wriggle' ? 'cat-wriggle' : ''}`}
            style={{
              imageRendering: 'pixelated',
              transform: facingLeft ? 'scaleX(-1)' : 'none',
            }}
          />
        </button>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Hide chef cat mascot"
          className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#dce3d8] bg-[#FFFFFF] text-[#1C1917] opacity-0 shadow-xs transition-opacity group-hover:opacity-100 focus:opacity-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
