import { z } from 'zod';
import { fetchBusinessAnalytics } from '../data/analyticsData.js';
import { findBusinessByOwnerId } from '../data/businessData.js';
import { AppError } from '../utils/AppError.js';

const analyticsQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  groupBy: z.enum(['day', 'week']).default('day'),
});

/**
 * Computes sales, sell-through, no-show rate, best-sellers, and waste-avoided trend.
 * @param {object} params
 * @param {string} params.ownerId
 * @param {Record<string, unknown>} params.query
 */
export async function getBusinessAnalytics({ ownerId, query }) {
  const business = await findBusinessByOwnerId(ownerId);
  if (!business) {
    throw new AppError('Business profile required', 404, 'BUSINESS_NOT_FOUND');
  }

  const parsed = analyticsQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new AppError('Invalid analytics date range', 400, 'VALIDATION_ERROR');
  }

  const now = new Date();
  const toDate = parsed.data.to || now;
  const fromDate = parsed.data.from || new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);
  if (fromDate > toDate) {
    throw new AppError('"from" date must be before "to" date', 400, 'VALIDATION_ERROR');
  }

  const raw = await fetchBusinessAnalytics({
    businessId: business.id,
    fromDate,
    toDate,
    groupBy: parsed.data.groupBy,
  });

  const { summary, totalListed, bestSellers, trend } = raw;
  const totalOutcomeOrders = summary.collected_orders + summary.no_show_orders;
  const sellThroughRate =
    totalListed > 0 ? Math.round((summary.items_rescued / totalListed) * 100) : 0;
  const noShowRate =
    totalOutcomeOrders > 0 ? Math.round((summary.no_show_orders / totalOutcomeOrders) * 100) : 0;

  return {
    range: { from: fromDate.toISOString(), to: toDate.toISOString(), groupBy: parsed.data.groupBy },
    itemsRescued: summary.items_rescued,
    revenueInr: summary.revenue_inr,
    originalValueRecoveredInr: summary.original_value_recovered_inr,
    sellThroughRate,
    noShowRate,
    bestSellers,
    trend,
  };
}
