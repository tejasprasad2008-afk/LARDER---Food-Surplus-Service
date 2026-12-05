import { z } from 'zod';
import { getSupabaseAdmin } from '../config/supabase.js';
import { deleteProfileById, findProfileById, upsertProfile } from '../data/profileData.js';
import { insertSecurityEvent } from '../data/securityEventData.js';
import { AppError } from '../utils/AppError.js';

const onboardSchema = z.object({
  role: z.enum(['customer', 'business']),
  displayName: z.string().trim().min(1, 'Display name is required').max(80),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Privacy Notice to continue' }),
  }),
});

/**
 * Returns the user's profile or null if onboarding has not been completed.
 * @param {string} userId
 * @returns {Promise<object | null>}
 */
export async function getCurrentUserProfile(userId) {
  return findProfileById(userId);
}

/**
 * Validates onboarding input, persists role/displayName/consent, and logs a security event.
 * @param {object} params
 * @param {string} params.userId
 * @param {unknown} params.body
 * @returns {Promise<object>} Saved profile.
 */
export async function onboardUser({ userId, body }) {
  const parsed = onboardSchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', parsed.error.flatten());
  }

  const profile = await upsertProfile({
    userId,
    role: parsed.data.role,
    displayName: parsed.data.displayName,
    consentAcceptedAt: new Date(),
  });

  await insertSecurityEvent({
    userId,
    type: 'user_onboarded',
    meta: { role: parsed.data.role },
  });

  return profile;
}

/**
 * Deletes the user's profile/cascaded data, removes Supabase Auth user if configured,
 * and records an anonymized security audit event.
 * @param {string} userId
 * @returns {Promise<{ deleted: boolean }>}
 */
export async function deleteUserAccount(userId) {
  const deleted = await deleteProfileById(userId);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.auth.admin.deleteUser(userId);
  }

  await insertSecurityEvent({
    userId: null,
    type: 'account_deleted',
    meta: { reason: 'user_requested' },
  });

  return { deleted };
}
