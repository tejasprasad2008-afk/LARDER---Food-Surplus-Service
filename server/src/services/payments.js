/**
 * Payment service interface.
 * MVP uses pay-at-counter; a gateway (e.g. Razorpay) can replace these
 * implementations later without changing reservation controllers or routes.
 */

/**
 * Initiates a payment record for a reservation.
 * @param {object} params
 * @param {number} params.amountInr
 * @param {string} params.reservationRef
 * @returns {Promise<{ method: 'pay_at_counter', status: 'pending_counter', reference: string }>}
 */
export async function createPaymentIntent({ amountInr, reservationRef }) {
  return {
    method: 'pay_at_counter',
    status: 'pending_counter',
    reference: `COUNTER-${reservationRef}-${amountInr}`,
  };
}

/**
 * Confirms payment at collection time.
 * @param {string} reference
 */
export async function confirmPayment(reference) {
  return { status: 'settled', reference };
}

/**
 * Processes a cancellation/refund (no-op for pay-at-counter MVP).
 * @param {string} reference
 */
export async function refundPayment(reference) {
  return { status: 'cancelled', reference };
}
