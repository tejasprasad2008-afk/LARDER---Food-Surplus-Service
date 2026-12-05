export const CATEGORY_OPTIONS = [
  { value: 'bread', label: 'Bread', defaultBestBeforeHours: 12 },
  { value: 'pastry', label: 'Pastry', defaultBestBeforeHours: 8 },
  { value: 'cake', label: 'Cake', defaultBestBeforeHours: 12 },
  { value: 'sandwich', label: 'Sandwich', defaultBestBeforeHours: 4 },
  { value: 'meal', label: 'Meal', defaultBestBeforeHours: 4 },
  { value: 'other', label: 'Other', defaultBestBeforeHours: 6 },
];

export const DIET_OPTIONS = [
  { value: 'veg', label: 'Veg' },
  { value: 'egg', label: 'Contains Egg' },
  { value: 'non-veg', label: 'Non-Veg' },
];

export const ALLERGEN_OPTIONS = ['gluten', 'dairy', 'egg', 'nuts', 'soy', 'sesame'];

/**
 * Formats a Date into local datetime-local input value (YYYY-MM-DDTHH:mm).
 * @param {Date} date
 * @returns {string}
 */
export function toDateTimeLocal(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * Computes default start and floor prices (65% and 40% of original) for <30s listing.
 * @param {number} originalPrice
 * @returns {{ startPrice: number, floorPrice: number }}
 */
export function computeDefaultPrices(originalPrice) {
  const orig = Number(originalPrice) || 0;
  return {
    startPrice: Math.max(1, Math.round(orig * 0.65)),
    floorPrice: Math.max(1, Math.round(orig * 0.4)),
  };
}

/**
 * Returns default best-before hours for a given category.
 * @param {string} category
 * @returns {number}
 */
export function getDefaultBestBeforeHours(category) {
  return CATEGORY_OPTIONS.find((c) => c.value === category)?.defaultBestBeforeHours ?? 6;
}
