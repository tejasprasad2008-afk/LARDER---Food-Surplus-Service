import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LiquidBackdrop } from '../../components/ui/LiquidBackdrop.jsx';
import './dishMenu.css';

const CDN = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';
const still = (name) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(`${CDN}${name}.png`)}&w=1920&q=85`;

const DISHES = [
  {
    id: 'bibimbap',
    tab: 'Bibimbap',
    title: ['The Stone', 'Bowl'],
    desc: 'Sizzling rice. Bulgogi beef. Gochujang.',
    start: still('hf_20261212_184622_013f0a17-3d41-49a1-882a-6078dee5193c'),
    video: `${CDN}hf_20261212_184711_d059fa76-242b-4d56-897a-73776729d4f7.mp4`,
    plate: still('hf_20261212_184531_4c1d66bb-d81d-4b3f-a4df-5b0837613dc9'),
    alt: 'Stone pot bibimbap',
    reveal: 2.0,
  },
  {
    id: 'dumplings',
    tab: 'Dumplings',
    title: ['The', 'Steamer'],
    desc: 'Pork and chive. Chili soy. Twelve pieces.',
    start: still('hf_20261212_184624_3c9880c6-a7ed-4338-865e-1dee58fff0a8'),
    video: `${CDN}hf_20261212_184714_1d925bed-7735-4b54-88fb-7e8dd1e6fd54.mp4`,
    plate: still('hf_20261212_184537_8af92c4e-97aa-4845-a6ca-0ce8ff63b28f'),
    alt: 'Steamed dumplings',
    reveal: 2.2,
  },
  {
    id: 'chicken',
    tab: 'Chicken',
    title: ['The Crunch', 'Bucket'],
    desc: 'Double fried. Sticky glaze. Sesame.',
    size: '8 pieces',
    sauces: ['Soy garlic', 'Yangnyeom', 'Honey butter'],
    start: still('hf_20261212_184626_0ba33727-a4ae-48c6-956b-b7b21f6a337d'),
    video: `${CDN}hf_20261212_184718_b4dc50b9-9931-46a3-929a-765435f3cb91.mp4`,
    plate: still('hf_20261212_184544_ef140212-c090-4256-a78a-b814a7214469'),
    alt: 'Korean fried chicken',
    reveal: 1.9,
  },
];

const reducedMotion = () =>
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

/** One dish: empty vessel, build video on top, finished plate on top of that. */
function Dish({ dish, active }) {
  const videoRef = useRef(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const [shown, setShown] = useState(false);
  const [sauce, setSauce] = useState(dish.sauces?.[0]);

  // Builds only the first time the section arrives.
  useEffect(() => {
    if (active) setStarted(true);
  }, [active]);

  useEffect(() => {
    if (!started) return undefined;
    const video = videoRef.current;
    const finish = () => {
      setDone(true);
      setShown(true);
    };
    if (reducedMotion()) {
      finish();
      return undefined;
    }
    let raf;
    let running = false;
    const watch = () => {
      if (video.currentTime >= dish.reveal) setShown(true);
      else raf = window.requestAnimationFrame(watch);
    };
    const onPlaying = () => {
      running = true;
      setPlaying(true);
      raf = window.requestAnimationFrame(watch);
    };
    video.addEventListener('playing', onPlaying, { once: true });
    video.addEventListener('ended', finish);
    video.addEventListener('error', finish);
    const failsafe = window.setTimeout(() => {
      if (!running) finish();
    }, 9000);
    video.currentTime = 0;
    video.play()?.catch(finish);
    return () => {
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('ended', finish);
      video.removeEventListener('error', finish);
      window.clearTimeout(failsafe);
      window.cancelAnimationFrame(raf);
    };
  }, [started, dish.reveal]);

  let mediaState = playing ? 'playing' : '';
  if (done) mediaState = 'done';

  return (
    <article className={`dm-sec dm-${dish.id}${shown ? ' shown' : ''}`} inert={!active}>
      <div className={`dm-media ${mediaState}`}>
        <img className="dm-start" src={dish.start} alt="" loading="lazy" />
        <video ref={videoRef} src={dish.video} muted playsInline preload="metadata" />
        <img className="dm-plate" src={dish.plate} alt={dish.alt} loading="lazy" />
      </div>
      <div className="dm-copy">
        <h2 className="dm-title">
          {dish.title[0]}
          <br />
          {dish.title[1]}
        </h2>
        <p>{dish.desc}</p>
        {dish.size ? <p>{dish.size}</p> : null}
        {dish.sauces ? (
          <div className="dm-opts lg-host">
            <LiquidBackdrop radius={10} />
            {dish.sauces.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={sauce === option}
                onClick={() => setSauce(option)}
              >
                {option}
              </button>
            ))}
          </div>
        ) : null}
        <Link className="dm-add lg-host" to="/browse?category=meal">
          <LiquidBackdrop radius={12} />
          Find meals near you
        </Link>
      </div>
    </article>
  );
}

/**
 * Three dishes that build themselves. The stage stays pinned while the page
 * scrolls, stepping one whole dish at a time.
 */
export function DishMenu() {
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const update = () => {
      // offsetTop is how far the sticky stage has travelled inside its track.
      const height = stage.offsetHeight || 1;
      setIndex(Math.min(2, Math.max(0, Math.round(stage.offsetTop / height))));
      const rect = track.getBoundingClientRect();
      setVisible(rect.top < window.innerHeight * 0.4 && rect.bottom > window.innerHeight * 0.6);
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const goTo = (next) => {
    const stickyTop = parseFloat(window.getComputedStyle(stageRef.current).top) || 0;
    const trackTop = trackRef.current.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: trackTop - stickyTop + next * stageRef.current.offsetHeight,
      behavior: reducedMotion() ? 'auto' : 'smooth',
    });
  };

  return (
    <section ref={trackRef} className="dm-track" aria-label="Larder Korean kitchen">
      <div ref={stageRef} className="dm-stage">
        <div className="dm-nav">
          <span className="dm-mark">LARDER</span>
          <div className="dm-tabs">
            {DISHES.map((dish, i) => (
              <button
                key={dish.id}
                type="button"
                aria-current={index === i ? 'true' : undefined}
                onClick={() => goTo(i)}
              >
                {dish.tab}
              </button>
            ))}
          </div>
        </div>

        <div className="dm-slides" style={{ transform: `translateY(${-index * 100}%)` }}>
          {DISHES.map((dish, i) => (
            <div key={dish.id} className="dm-slot" style={{ top: `${i * 100}%` }}>
              <Dish dish={dish} active={visible && index === i} />
            </div>
          ))}
        </div>

        <button
          type="button"
          className="dm-chev"
          aria-label={index < 2 ? 'Next dish' : 'Back to first dish'}
          onClick={() => goTo(index < 2 ? index + 1 : 0)}
        >
          <svg viewBox="0 0 34 20" aria-hidden="true">
            <path d="M2 2l15 15L32 2" />
          </svg>
        </button>
      </div>
    </section>
  );
}
