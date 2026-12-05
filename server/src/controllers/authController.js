import { deleteUserAccount, getCurrentUserProfile, onboardUser } from '../services/authService.js';

/**
 * Returns the authenticated user's session identity and profile.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function getMe(req, res) {
  const profile = await getCurrentUserProfile(req.user.id);
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
      profile,
    },
  });
}

/**
 * Saves user role, display name, and privacy consent after sign up.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function postOnboard(req, res) {
  const profile = await onboardUser({ userId: req.user.id, body: req.body });
  res.status(200).json({
    success: true,
    data: { profile },
  });
}

/**
 * Deletes the authenticated user's account and personal data.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
export async function deleteMe(req, res) {
  const result = await deleteUserAccount(req.user.id);
  res.status(200).json({
    success: true,
    data: result,
  });
}
