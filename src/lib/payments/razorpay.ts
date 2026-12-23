import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Razorpay REST helpers (no SDK dependency).
 * Keys come from RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET. Never hard-code keys.
 */

export type RazorpayConfig = { keyId: string; keySecret: string };

export function getRazorpayConfig(): RazorpayConfig | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

function authHeader(config: RazorpayConfig): string {
  return `Basic ${Buffer.from(`${config.keyId}:${config.keySecret}`).toString('base64')}`;
}

export async function createRazorpayOrder(input: {
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string }> {
  const config = getRazorpayConfig();
  if (!config) throw new Error('Razorpay is not configured');

  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: authHeader(config),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: 'INR',
      receipt: input.receipt,
      notes: input.notes,
    }),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Razorpay order request failed with status ${res.status}`);
  }
  return (await res.json()) as { id: string; amount: number; currency: string };
}

/** Signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string): boolean {
  const config = getRazorpayConfig();
  if (!config) return false;
  const expected = createHmac('sha256', config.keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export type RazorpayPayment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
};

export async function fetchRazorpayPayment(paymentId: string): Promise<RazorpayPayment> {
  const config = getRazorpayConfig();
  if (!config) throw new Error('Razorpay is not configured');

  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: authHeader(config) },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Razorpay payment lookup failed with status ${res.status}`);
  }
  return (await res.json()) as RazorpayPayment;
}
