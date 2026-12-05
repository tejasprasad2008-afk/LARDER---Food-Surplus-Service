import { getPool } from '../db/pool.js';

/**
 * Inserts a new surplus food listing for a business.
 * @param {object} data
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object>}
 */
export async function insertListing(data, pool = getPool()) {
  const { rows } = await pool.query(
    `INSERT INTO listings (
       business_id, title, description, category, diet_type, allergens, image_url,
       original_price, start_price, floor_price, quantity_total, quantity_left,
       made_at, best_before, drop_start, pickup_start, pickup_end, status
     )
     VALUES (
       $1, $2, $3, $4, $5, $6, $7,
       $8, $9, $10, $11, $11,
       $12, $13, $14, $15, $16, $17
     )
     RETURNING id, business_id, title, description, category, diet_type, allergens, image_url,
               original_price, start_price, floor_price, quantity_total, quantity_left,
               made_at, best_before, drop_start, pickup_start, pickup_end, status, created_at`,
    [
      data.businessId,
      data.title,
      data.description,
      data.category,
      data.dietType,
      data.allergens,
      data.imageUrl,
      data.originalPrice,
      data.startPrice,
      data.floorPrice,
      data.quantityTotal,
      data.madeAt,
      data.bestBefore,
      data.dropStart,
      data.pickupStart,
      data.pickupEnd,
      data.status,
    ]
  );
  return rows[0];
}

/**
 * Lists paginated listings owned by a specific business.
 * @param {object} params
 * @param {string} params.businessId
 * @param {number} params.limit
 * @param {number} params.offset
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object[]>}
 */
export async function findListingsByBusinessId({ businessId, limit, offset }, pool = getPool()) {
  const { rows } = await pool.query(
    `SELECT id, business_id, title, description, category, diet_type, allergens, image_url,
            original_price, start_price, floor_price, quantity_total, quantity_left,
            made_at, best_before, drop_start, pickup_start, pickup_end, status, created_at
     FROM listings
     WHERE business_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [businessId, limit, offset]
  );
  return rows;
}

/**
 * Fetches a single listing with its owning business owner_id for authorization checks.
 * @param {string} listingId
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object | null>}
 */
export async function findListingWithOwner(listingId, pool = getPool()) {
  const { rows } = await pool.query(
    `SELECT l.id, l.business_id, l.title, l.description, l.category, l.diet_type,
            l.allergens, l.image_url, l.original_price, l.start_price, l.floor_price,
            l.quantity_total, l.quantity_left, l.made_at, l.best_before, l.drop_start,
            l.pickup_start, l.pickup_end, l.status, l.created_at, b.owner_id
     FROM listings l
     JOIN businesses b ON b.id = l.business_id
     WHERE l.id = $1`,
    [listingId]
  );
  return rows[0] || null;
}

/**
 * Updates editable fields on a listing owned by businessId.
 * @param {object} params
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object | null>}
 */
export async function updateListingById(
  { listingId, businessId, quantityLeft, status, startPrice, floorPrice },
  pool = getPool()
) {
  const { rows } = await pool.query(
    `UPDATE listings
     SET quantity_left = COALESCE($3, quantity_left),
         quantity_total = GREATEST(quantity_total, COALESCE($3, quantity_left)),
         status = COALESCE($4, status),
         start_price = COALESCE($5, start_price),
         floor_price = COALESCE($6, floor_price)
     WHERE id = $1 AND business_id = $2
     RETURNING id, business_id, title, description, category, diet_type, allergens, image_url,
               original_price, start_price, floor_price, quantity_total, quantity_left,
               made_at, best_before, drop_start, pickup_start, pickup_end, status, created_at`,
    [
      listingId,
      businessId,
      quantityLeft ?? null,
      status ?? null,
      startPrice ?? null,
      floorPrice ?? null,
    ]
  );
  return rows[0] || null;
}

/**
 * Lists saved listing templates for a business.
 * @param {string} businessId
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object[]>}
 */
export async function findTemplatesByBusinessId(businessId, pool = getPool()) {
  const { rows } = await pool.query(
    `SELECT id, business_id, name, payload, created_at
     FROM listing_templates
     WHERE business_id = $1
     ORDER BY created_at DESC
     LIMIT 20`,
    [businessId]
  );
  return rows;
}

/**
 * Saves a reusable listing template for a business.
 * @param {object} params
 * @param {import('pg').Pool} [pool]
 * @returns {Promise<object>}
 */
export async function insertListingTemplate({ businessId, name, payload }, pool = getPool()) {
  const { rows } = await pool.query(
    `INSERT INTO listing_templates (business_id, name, payload)
     VALUES ($1, $2, $3::jsonb)
     RETURNING id, business_id, name, payload, created_at`,
    [businessId, name, JSON.stringify(payload)]
  );
  return rows[0];
}
