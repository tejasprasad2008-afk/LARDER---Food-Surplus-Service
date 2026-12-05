import './CountdownChip.css';

const THRESHOLDS_MIN = [60, 30, 15, 5];

/**
 * Formats remaining milliseconds into a compact countdown string.
 * @param {number} remainingMs
 * @returns {string}
 */
function formatRemaining(remainingMs) {
  if (remainingMs <= 0) return 'Pickup ended';
  const totalSec = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) return `${hours}h ${mins}m left`;
  if (mins > 0) return `${mins}m ${secs}s left`;
  return `${secs}s left`;
}

/**
 * Displays a visual countdown driven by a shared `nowMs` tick, while
 * announcing to screen readers only at meaningful minute thresholds.
 * @param {object} props
 * @param {string} props.pickupEnd
 * @param {number} props.nowMs
 * @param {string} [props.itemLabel='Pickup']
 */
export function CountdownChip({ pickupEnd, nowMs, itemLabel = 'Pickup' }) {
  const endMs = new Date(pickupEnd).getTime();
  const remainingMs = endMs - nowMs;
  const remainingMin = Math.ceil(remainingMs / 60_000);
  const thresholdHit = THRESHOLDS_MIN.find((t) => remainingMin === t);

  const announcement =
    remainingMs <= 0
      ? `${itemLabel} window ended`
      : thresholdHit
        ? `${itemLabel}: ${thresholdHit} minutes remaining`
        : '';

  return (
    <>
      <span className="ui-countdown" aria-hidden="true">
        ⏱ {formatRemaining(remainingMs)}
      </span>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </>
  );
}
