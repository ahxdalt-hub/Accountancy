import { getRazorpayConfig } from './razorpay';

/**
 * Payment provider selection.
 * - Razorpay is used automatically when RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set.
 * - PAYMENT_PROVIDER=mock enables test payments for local development only.
 * - Otherwise payments are "none" and checkout shows a clear notice.
 */
export type PaymentProviderName = 'razorpay' | 'mock' | 'none';

export function getPaymentProvider(): PaymentProviderName {
  if (getRazorpayConfig()) return 'razorpay';
  if (process.env.PAYMENT_PROVIDER?.trim().toLowerCase() === 'mock') return 'mock';
  return 'none';
}

export function isTestPaymentProvider(): boolean {
  return getPaymentProvider() === 'mock';
}
