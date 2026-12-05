import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../services/apiClient.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

/**
 * Business profile form with 14-digit FSSAI, cancel cutoff, and optional Places Autocomplete.
 * @param {object} props
 * @param {string} props.token
 * @param {object | null} props.business
 * @param {(b: object) => void} props.onSaved
 */
export function BusinessProfileForm({ token, business, onSaved }) {
  const [name, setName] = useState(business?.name || '');
  const [address, setAddress] = useState(business?.address || '');
  const [lat, setLat] = useState(business?.lat ?? '');
  const [lng, setLng] = useState(business?.lng ?? '');
  const [phone, setPhone] = useState(business?.phone || '');
  const [fssaiNumber, setFssaiNumber] = useState(business?.fssai_number || '');
  const [cancelCutoffMinutes, setCancelCutoffMinutes] = useState(
    business?.cancel_cutoff_minutes ?? 30
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const addressRef = useRef(null);

  useEffect(() => {
    const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!mapsKey || !window.google?.maps?.places || !addressRef.current) return;
    const autocomplete = new window.google.maps.places.Autocomplete(addressRef.current, {
      componentRestrictions: { country: 'in' },
      fields: ['formatted_address', 'geometry'],
    });
    autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace();
      if (place.formatted_address) setAddress(place.formatted_address);
      if (place.geometry?.location) {
        setLat(place.geometry.location.lat());
        setLng(place.geometry.location.lng());
      }
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('');
    setSaving(true);
    try {
      const payload = {
        name,
        address,
        phone,
        fssaiNumber,
        cancelCutoffMinutes: Number(cancelCutoffMinutes),
      };
      if (lat !== '' && lng !== '') {
        payload.lat = Number(lat);
        payload.lng = Number(lng);
      }
      const data = await apiRequest('/business/me', {
        method: 'PUT',
        token,
        body: JSON.stringify(payload),
      });
      onSaved(data.business);
      setStatus('Business profile saved.');
    } catch (err) {
      setError(err.message || 'Could not save business profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <div className="biz-header-row">
        <h2>Business Profile</h2>
        {business ? (
          <Badge tone={business.verified ? 'success' : 'warning'}>
            {business.verified ? 'Verified' : 'Pending verification'}
          </Badge>
        ) : null}
      </div>
      {business && !business.verified ? (
        <p className="biz-hint">
          Your FSSAI licence is pending verification. Once verified, you can publish listings.
        </p>
      ) : null}
      <Toast tone="error">{error}</Toast>
      <Toast tone="success">{status}</Toast>
      <form onSubmit={handleSubmit}>
        <Input
          label="Business name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <Input
          ref={addressRef}
          label="Address (Hyderabad)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
        />
        <Input
          label="Phone number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
        {/* LEGAL-REVIEW: 14-digit FSSAI licence/registration number */}
        <Input
          label="FSSAI licence/registration number (14 digits)"
          value={fssaiNumber}
          onChange={(e) => setFssaiNumber(e.target.value)}
          pattern="[0-9]{14}"
          maxLength={14}
          required
        />
        <Input
          label="Cancellation cut-off (minutes before pickup end)"
          type="number"
          min={0}
          max={240}
          value={cancelCutoffMinutes}
          onChange={(e) => setCancelCutoffMinutes(e.target.value)}
          required
        />
        <div className="biz-sticky-bar">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save business profile'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
