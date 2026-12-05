import { config } from '../config/env.js';

const HYDERABAD_DEFAULT = { lat: 17.4435, lng: 78.3772 };

/**
 * Geocodes a street address via Google Geocoding API when configured.
 * Falls back gracefully to Hyderabad center coordinates if the key is missing or fails.
 * @param {string} address
 * @returns {Promise<{ lat: number, lng: number, geocoded: boolean }>}
 */
export async function geocodeAddress(address) {
  if (!config.googleGeocodingApiKey) {
    return { ...HYDERABAD_DEFAULT, geocoded: false };
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
      address
    )}&key=${encodeURIComponent(config.googleGeocodingApiKey)}`;
    const res = await fetch(url);
    const data = await res.json();
    const loc = data?.results?.[0]?.geometry?.location;
    if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) {
      return { lat: loc.lat, lng: loc.lng, geocoded: true };
    }
  } catch {
    // Graceful fallback when geocoding fails
  }

  return { ...HYDERABAD_DEFAULT, geocoded: false };
}

/**
 * Uses Gemini API (server-side) to suggest a draft listing from a base64 food photo.
 * Never auto-publishes; degrades gracefully when GEMINI_API_KEY is missing.
 * @param {object} params
 * @param {string} params.imageBase64 - Base64-encoded image bytes (without data URI prefix).
 * @param {string} params.mimeType - Image MIME type.
 * @returns {Promise<{ available: boolean, draft: object | null }>}
 */
export async function draftListingFromPhoto({ imageBase64, mimeType }) {
  if (!config.geminiApiKey) {
    return { available: false, draft: null };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.geminiModel
  )}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;

  const prompt = [
    'Analyze this surplus food photo for a local bakery/cafe/restaurant marketplace in Hyderabad.',
    'Return ONLY valid JSON with keys:',
    'title (short dish name, max 50 chars),',
    'category (one of: bread, pastry, cake, sandwich, meal, other),',
    'dietType (one of: veg, egg, non-veg),',
    'allergens (array from: gluten, dairy, egg, nuts, soy, sesame).',
  ].join(' ');

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data: imageBase64 } }],
          },
        ],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });

    if (!res.ok) return { available: false, draft: null };
    const payload = await res.json();
    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return { available: false, draft: null };

    const parsed = JSON.parse(text);
    return {
      available: true,
      draft: {
        title: String(parsed.title || '').slice(0, 60),
        category: ['bread', 'pastry', 'cake', 'sandwich', 'meal', 'other'].includes(parsed.category)
          ? parsed.category
          : 'other',
        dietType: ['veg', 'egg', 'non-veg'].includes(parsed.dietType) ? parsed.dietType : 'veg',
        allergens: Array.isArray(parsed.allergens) ? parsed.allergens.slice(0, 6) : [],
      },
    };
  } catch {
    return { available: false, draft: null };
  }
}
