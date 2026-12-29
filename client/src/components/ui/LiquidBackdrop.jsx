import { useEffect, useRef, useState } from 'react';
import LiquidGlass from 'liquid-glass-react';
import './liquidBackdrop.css';

const reducedMotion = () =>
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

/**
 * Liquid glass painted behind the content of its parent, which needs the `lg-host` class
 * and its own positioning. The content stays ordinary DOM, so links and buttons keep
 * their semantics and clicks.
 *
 * @param {Object} props
 * @param {number} [props.radius] - corner radius in px
 */
export function LiquidBackdrop({ radius = 999 }) {
  const layerRef = useRef(null);
  const hostRef = useRef(null);
  const [size, setSize] = useState(null);

  useEffect(() => {
    const layer = layerRef.current;
    hostRef.current = layer.parentElement;
    if (!window.ResizeObserver) return undefined;
    const observer = new window.ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = layer;
      setSize(width && height ? { width, height } : null);
    });
    observer.observe(layer);
    return () => observer.disconnect();
  }, []);

  return (
    <span ref={layerRef} className="lg-layer" aria-hidden="true">
      {size ? (
        // The library only measures itself on mount, so a new size means a new instance.
        <LiquidGlass
          key={`${size.width}x${size.height}`}
          mouseContainer={hostRef}
          cornerRadius={radius}
          padding="0"
          // Negative bends inward. Outward samples past the edge and leaves dark corner smudges.
          displacementScale={-36}
          blurAmount={0.04}
          saturation={150}
          aberrationIntensity={1}
          elasticity={reducedMotion() ? 0 : 0.18}
          style={{ position: 'absolute', top: '50%', left: '50%' }}
        >
          <span style={{ display: 'block', ...size }} />
        </LiquidGlass>
      ) : null}
    </span>
  );
}
