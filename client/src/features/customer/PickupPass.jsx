import { useEffect, useState } from 'react';
import { Navigation } from 'lucide-react';
import QRCode from 'qrcode';

/** QR code paired with the 6-character text pickup code. */
export function PickupQr({ code }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    QRCode.toDataURL(code, { width: 120, margin: 1 })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [code]);

  return (
    <div className="mt-3 flex items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR code for pickup code ${code}`}
          width={96}
          height={96}
          className="rounded-lg bg-white p-1"
        />
      ) : null}
      <div>
        <div className="text-xs font-semibold text-emerald-900">Pickup code</div>
        <strong className="text-2xl font-extrabold tracking-widest text-emerald-950">{code}</strong>
      </div>
    </div>
  );
}

/** Where to go and by when, for one reservation. */
export function PickupDetails({ reservation: r }) {
  if (!r.pickup_end) return null;
  return (
    <p className="mt-2 mb-0 text-sm text-slate-700">
      Collect by{' '}
      <strong>
        {new Date(r.pickup_end).toLocaleString('en-IN', {
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
        })}
      </strong>
      {r.business_address ? ` · ${r.business_address}` : ''}
      {r.business_lat ? (
        <>
          {' · '}
          <a
            className="inline-flex items-center gap-1 font-semibold text-[#14532D] underline"
            href={`https://www.google.com/maps/dir/?api=1&destination=${r.business_lat},${r.business_lng}`}
            target="_blank"
            rel="noreferrer"
          >
            <Navigation className="h-4 w-4" aria-hidden="true" />
            Get directions
          </a>
        </>
      ) : null}
    </p>
  );
}
