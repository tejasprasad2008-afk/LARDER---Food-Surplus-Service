import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Pencil } from 'lucide-react';
import { LiquidBackdrop } from '../../components/ui/LiquidBackdrop.jsx';
import { createFudgeStory } from './fudgeEngine.js';
import './fudge.css';

// prettier-ignore
const TAGS = {
  3: [
    { label: 'Dark Cocoa', x: 330, y: 196, dot: '540,322', mdot: '470,600', t: 70, mx: 27, row: 0 },
    { label: 'Warm Pour', x: 222, y: 398, dot: '343,478', mdot: '560,630', t: 72, mx: 27, row: 1 },
    { label: 'Sea Salt', x: 206, y: 648, dot: '420,616', mdot: '650,655', t: 74, mx: 27, row: 2 },
    { label: 'Hot Fudge', x: 1012, y: 146, dot: '798,226', mdot: '850,650', t: 76, mx: 73, row: 0 },
    { label: 'Brown Butter', x: 1228, y: 356, dot: '1040,440', mdot: '960,615', t: 78, mx: 73, row: 1 },
    { label: 'Slow Drip', x: 1203, y: 638, dot: '1024,612', mdot: '1050,575', t: 80, mx: 73, row: 2 },
  ],
  4: [
    { label: 'Fresh Raspberry', x: 190, y: 222, dot: '392,214', mdot: '444,244', t: 104, mx: 27, row: 0 },
    { label: 'White Chocolate', x: 1226, y: 126, dot: '1008,168', mdot: '1012,186', t: 106, mx: 73, row: 0 },
  ],
};

const tagStyle = (x, y, mx, row) => ({ '--x': x, '--y': y, '--mx': `${mx}%`, '--row': row });

function TagGroup({ section }) {
  return (
    <>
      <svg className="fs-lines" aria-hidden="true">
        {TAGS[section].map((tag) => (
          <g key={tag.label} data-line={tag.label}>
            <line />
            <circle />
          </g>
        ))}
      </svg>
      {TAGS[section].map((tag) => (
        <span
          key={tag.label}
          className="fs-tag"
          style={tagStyle(tag.x, tag.y, tag.mx, tag.row)}
          data-id={tag.label}
          data-t={tag.t}
          data-dot={tag.dot}
          data-mdot={tag.mdot}
        >
          {tag.label}
        </span>
      ))}
    </>
  );
}

/** Splits words into letters; letters on one side type in one after another. */
function Letters({ words }) {
  let index = -1;
  return words.map(([word, className]) => (
    <span key={word} className={`fs-word ${className}`} aria-hidden="true">
      {[...word].map((char, i) => {
        index += 1;
        return (
          // The word is static text, so position is a stable key.
          <span key={i} data-letter={index}>
            {char}
          </span>
        );
      })}
    </span>
  ));
}

function Toggle({ options, initial, className }) {
  const [selected, setSelected] = useState(initial);
  return (
    <div className={`fs-toggle fs-fade lg-host ${className}`}>
      <LiquidBackdrop />
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={selected === option}
          onClick={() => setSelected(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

/**
 * Landing hero: scrolling slides four coloured sections past one green-screen
 * keyed video of a brownie being built.
 */
export function FudgeStory() {
  const trackRef = useRef(null);

  useEffect(() => createFudgeStory(trackRef.current), []);

  return (
    <section ref={trackRef} className="fs-track" aria-labelledby="hero-heading">
      <div className="fs-stage">
        <div className="fs-bg fs-b1" data-layer="1">
          <span className="fs-giant" aria-hidden="true">
            LARDER.
          </span>
        </div>
        <div className="fs-bg fs-b2" data-layer="2">
          <span className="fs-half" />
        </div>
        <div className="fs-bg fs-b3" data-layer="3" />
        <div className="fs-bg fs-b4" data-layer="4" />

        <canvas className="fs-canvas" aria-hidden="true" />

        <div className="fs-layer" data-layer="1">
          <p className="fs-daily fs-rv">Baked Daily</p>
          <h1 id="hero-heading" className="fs-title">
            <span className="fs-rv">Midnight</span>
            <span className="fs-rv">Fudge</span>
          </h1>
          <Link className="fs-pill fs-order fs-rv lg-host" to="/browse">
            <LiquidBackdrop />
            Order Now
          </Link>
        </div>

        <div className="fs-layer" data-layer="2">
          <div className="fs-s2l">
            <h2 className="sr-only">Vanilla Bean</h2>
            <span className="fs-script fs-v fs-fade" aria-hidden="true">
              V
            </span>
            <Letters
              words={[
                ['anilla', 'fs-anilla'],
                ['Bean', 'fs-bean'],
              ]}
            />
            <span className="fs-label fs-fade">Real Vanilla</span>
            <Link className="fs-pill fs-choose fs-fade lg-host" to="/browse">
              <LiquidBackdrop />
              Choose Flavor
            </Link>
            <Toggle options={['Classic', 'Rich']} initial="Rich" className="fs-toggle-l" />
          </div>
          <div className="fs-s2r">
            <h2 className="sr-only">Slow Churned</h2>
            <span className="fs-script fs-s fs-fade" aria-hidden="true">
              S
            </span>
            <Letters
              words={[
                ['low', 'fs-low'],
                ['Churned', 'fs-churned'],
              ]}
            />
            <span className="fs-label fs-fade">Extra Creamy</span>
            <Link className="fs-pill fs-choose fs-fade lg-host" to="/browse">
              <LiquidBackdrop />
              Choose Style
            </Link>
            <Toggle options={['Light', 'Indulgent']} initial="Light" className="fs-toggle-r" />
          </div>
        </div>

        <div className="fs-layer" data-layer="3">
          <TagGroup section={3} />
        </div>

        <div className="fs-layer" data-layer="4">
          <TagGroup section={4} />
          <Link
            className="fs-tag fs-build lg-host"
            to="/browse"
            data-id="build"
            data-t="108"
            style={tagStyle(166, 524, 27, 1)}
          >
            <LiquidBackdrop />
            Build Yours
            <span className="fs-pencil">
              <Pencil aria-hidden="true" />
            </span>
          </Link>
          <Link
            className="fs-tag fs-menu lg-host"
            to="/browse"
            data-id="menu"
            data-t="110"
            style={tagStyle(1312, 716, 73, 1)}
          >
            <LiquidBackdrop />
            See Menu
            <ChevronRight aria-hidden="true" />
          </Link>
        </div>

        <div className="fs-dashes" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    </section>
  );
}
