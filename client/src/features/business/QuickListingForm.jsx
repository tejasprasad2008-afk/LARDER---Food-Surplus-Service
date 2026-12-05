import { useState } from 'react';
import { apiRequest } from '../../services/apiClient.js';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import {
  ALLERGEN_OPTIONS,
  CATEGORY_OPTIONS,
  DIET_OPTIONS,
  computeDefaultPrices,
  getDefaultBestBeforeHours,
  toDateTimeLocal,
} from './listingDefaults.js';

/**
 * <30-second surplus listing creation form with category defaults, templates, and Gemini photo draft.
 * @param {object} props
 * @param {string} props.token
 * @param {boolean} props.verified
 * @param {object[]} props.templates
 * @param {(listing: object) => void} props.onCreated
 * @param {(template: object) => void} props.onTemplateSaved
 */
export function QuickListingForm({ token, verified, templates, onCreated, onTemplateSaved }) {
  const now = new Date();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('bread');
  const [dietType, setDietType] = useState('veg');
  const [allergens, setAllergens] = useState([]);
  const [originalPrice, setOriginalPrice] = useState('200');
  const [startPrice, setStartPrice] = useState('130');
  const [floorPrice, setFloorPrice] = useState('80');
  const [quantityTotal, setQuantityTotal] = useState('5');
  const [madeAt, setMadeAt] = useState(toDateTimeLocal(new Date(now.getTime() - 2 * 3600_000)));
  const [pickupStart, setPickupStart] = useState(toDateTimeLocal(now));
  const [pickupEnd, setPickupEnd] = useState(
    toDateTimeLocal(new Date(now.getTime() + 3 * 3600_000))
  );
  const [bestBefore, setBestBefore] = useState(
    toDateTimeLocal(new Date(now.getTime() + getDefaultBestBeforeHours('bread') * 3600_000))
  );
  const [confirmedWindow, setConfirmedWindow] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    const hours = getDefaultBestBeforeHours(nextCat);
    setBestBefore(toDateTimeLocal(new Date(Date.now() + hours * 3600_000)));
    setConfirmedWindow(false);
  };

  const handleOriginalPriceChange = (val) => {
    setOriginalPrice(val);
    const defaults = computeDefaultPrices(val);
    setStartPrice(String(defaults.startPrice));
    setFloorPrice(String(defaults.floorPrice));
  };

  const toggleAllergen = (item) => {
    setAllergens((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const applyTemplate = (templateId) => {
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl?.payload) return;
    const p = tpl.payload;
    if (p.title) setTitle(p.title);
    if (p.category) handleCategoryChange(p.category);
    if (p.dietType) setDietType(p.dietType);
    if (Array.isArray(p.allergens)) setAllergens(p.allergens);
    if (p.originalPrice) handleOriginalPriceChange(String(p.originalPrice));
    if (p.quantityTotal) setQuantityTotal(String(p.quantityTotal));
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setStatus('Reading photo...');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = String(reader.result).split(',')[1];
        const [uploadRes, draftRes] = await Promise.all([
          apiRequest('/business/upload', {
            method: 'POST',
            token,
            body: JSON.stringify({ mimeType: file.type, base64 }),
          }).catch(() => ({ imageUrl: null })),
          apiRequest('/business/draft-from-photo', {
            method: 'POST',
            token,
            body: JSON.stringify({ mimeType: file.type, base64 }),
          }).catch(() => ({ available: false })),
        ]);
        if (uploadRes?.imageUrl) setImageUrl(uploadRes.imageUrl);
        if (draftRes?.available && draftRes.draft) {
          if (draftRes.draft.title) setTitle(draftRes.draft.title);
          if (draftRes.draft.category) handleCategoryChange(draftRes.draft.category);
          if (draftRes.draft.dietType) setDietType(draftRes.draft.dietType);
          if (Array.isArray(draftRes.draft.allergens)) setAllergens(draftRes.draft.allergens);
          setStatus('Draft filled from photo. Please review and confirm.');
        } else {
          setStatus('Photo attached (AI draft unavailable).');
        }
      } catch (err) {
        setError(err.message || 'Could not process photo');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('');
    if (!confirmedWindow) {
      setError('Please confirm the suggested best-before window.');
      return;
    }
    setBusy(true);
    try {
      const data = await apiRequest('/listings', {
        method: 'POST',
        token,
        body: JSON.stringify({
          title,
          category,
          dietType,
          allergens,
          imageUrl: imageUrl || null,
          originalPrice: Number(originalPrice),
          startPrice: Number(startPrice),
          floorPrice: Number(floorPrice),
          quantityTotal: Number(quantityTotal),
          madeAt: new Date(madeAt).toISOString(),
          bestBefore: new Date(bestBefore).toISOString(),
          pickupStart: new Date(pickupStart).toISOString(),
          pickupEnd: new Date(pickupEnd).toISOString(),
        }),
      });
      onCreated(data.listing);
      setTitle('');
      setStatus('Listing published!');
    } catch (err) {
      setError(err.message || 'Could not publish listing');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTemplate = async () => {
    if (!title.trim()) return;
    try {
      const data = await apiRequest('/business/templates', {
        method: 'POST',
        token,
        body: JSON.stringify({
          name: title.trim(),
          payload: { title, category, dietType, allergens, originalPrice, quantityTotal },
        }),
      });
      onTemplateSaved(data.template);
      setStatus('Saved as template.');
    } catch (err) {
      setError(err.message || 'Could not save template');
    }
  };

  return (
    <Card>
      <h2>Create Surplus Listing</h2>
      {templates.length > 0 ? (
        <Select
          label="Load saved template"
          onChange={(e) => applyTemplate(e.target.value)}
          defaultValue=""
        >
          <option value="" disabled>
            Choose a template...
          </option>
          {templates.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>
              {tpl.name}
            </option>
          ))}
        </Select>
      ) : null}

      <Toast tone="error">{error}</Toast>
      <Toast tone="success">{status}</Toast>

      <form onSubmit={handleSubmit}>
        <div className="ui-field">
          <label className="ui-label" htmlFor="photo-upload">
            Food photo (optional — indicative photo only)
          </label>
          <input
            id="photo-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
          />
        </div>
        <Input
          label="Item title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <Select
          label="Category"
          value={category}
          onChange={(e) => handleCategoryChange(e.target.value)}
        >
          {CATEGORY_OPTIONS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
        <Select
          label="Diet type (mandatory)"
          value={dietType}
          onChange={(e) => setDietType(e.target.value)}
        >
          {DIET_OPTIONS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </Select>
        <fieldset className="biz-fieldset">
          <legend>Allergens</legend>
          <div className="biz-chips">
            {ALLERGEN_OPTIONS.map((item) => (
              <label key={item} className="biz-chip-label">
                <input
                  type="checkbox"
                  checked={allergens.includes(item)}
                  onChange={() => toggleAllergen(item)}
                />
                {item}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="biz-grid-3">
          <Input
            label="Original (₹)"
            type="number"
            min={1}
            value={originalPrice}
            onChange={(e) => handleOriginalPriceChange(e.target.value)}
            required
          />
          <Input
            label="Start (₹)"
            type="number"
            min={1}
            value={startPrice}
            onChange={(e) => setStartPrice(e.target.value)}
            required
          />
          <Input
            label="Floor (₹)"
            type="number"
            min={1}
            value={floorPrice}
            onChange={(e) => setFloorPrice(e.target.value)}
            required
          />
        </div>
        <Input
          label="Quantity available"
          type="number"
          min={1}
          value={quantityTotal}
          onChange={(e) => setQuantityTotal(e.target.value)}
          required
        />
        <div className="biz-grid-2">
          <Input
            label="Made at"
            type="datetime-local"
            value={madeAt}
            onChange={(e) => setMadeAt(e.target.value)}
            required
          />
          <Input
            label="Best before"
            type="datetime-local"
            value={bestBefore}
            onChange={(e) => setBestBefore(e.target.value)}
            required
          />
          <Input
            label="Pickup start"
            type="datetime-local"
            value={pickupStart}
            onChange={(e) => setPickupStart(e.target.value)}
            required
          />
          <Input
            label="Pickup end"
            type="datetime-local"
            value={pickupEnd}
            onChange={(e) => setPickupEnd(e.target.value)}
            required
          />
        </div>
        <label className="biz-confirm-row">
          <input
            type="checkbox"
            checked={confirmedWindow}
            onChange={(e) => setConfirmedWindow(e.target.checked)}
          />
          <span>I confirm the best-before time and details are accurate.</span>
        </label>
        <div className="biz-sticky-bar">
          <Button type="submit" disabled={busy || !verified}>
            {busy ? 'Publishing...' : verified ? 'Publish listing' : 'Verification pending'}
          </Button>
          <Button variant="secondary" onClick={handleSaveTemplate} disabled={!title.trim()}>
            Save template
          </Button>
        </div>
      </form>
    </Card>
  );
}
