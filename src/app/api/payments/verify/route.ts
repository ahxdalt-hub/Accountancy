import { NextResponse } from 'next/server';
import { getProductAmountPaise } from '@/config/products';
import { getSessionUser, setLocalSession } from '@/lib/auth';
import { isSupabaseMode } from '@/lib/env';
import { isTestPaymentProvider } from '@/lib/payments';
import { fetchRazorpayPayment, verifyRazorpaySignature } from '@/lib/payments/razorpay';
import { getStore, type OrderRecord } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Body = {
  orderId?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  mockOutcome?: 'success' | 'fail';
};

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/**
 * Server-side payment verification. Access is granted only here, after the
 * provider confirms the payment. A redirect or client flag never unlocks a course.
 */
export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return fail('Invalid request.', 400);
  }

  const orderId = body.orderId?.trim();
  if (!orderId) return fail('Missing order.', 400);

  const store = getStore();

  try {
    const order = await store.getOrder(orderId);
    if (!order) return fail('Order not found.', 404);

    // In local preview mode a signed-in user can only verify their own order.
    if (!isSupabaseMode()) {
      const current = await getSessionUser();
      if (current && current.id !== order.userId) return fail('This order belongs to another account.', 403);
    }

    // Already paid: return success (idempotent) and make sure access exists.
    if (order.status === 'paid') {
      await grantAccess(order);
      return NextResponse.json({ ok: true, alreadyPaid: true });
    }

    if (order.provider === 'razorpay') {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return fail('Incomplete payment details.', 400);
      }
      if (order.providerOrderId !== razorpay_order_id) {
        return fail('Payment does not match this order.', 400);
      }
      if (!verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
        return fail('Payment signature check failed.', 400);
      }

      // Confirm with Razorpay that the payment is real, captured and for the right amount
      // for the product on this order (price is re-derived server-side, not trusted from the row).
      const payment = await fetchRazorpayPayment(razorpay_payment_id);
      const expectedPaise = getProductAmountPaise(order.productId);
      if (payment.order_id !== order.providerOrderId || payment.amount !== expectedPaise) {
        return fail('Payment details do not match this order.', 400);
      }
      if (payment.status !== 'captured' && payment.status !== 'authorized') {
        await store.markOrderFailed(order.id);
        return fail('Payment is not complete.', 402);
      }

      const result = await store.markOrderPaid(order.id, payment.id);
      if (!result) return fail('Order not found.', 404);
      await grantAccess(result.order);
      return NextResponse.json({ ok: true });
    }

    if (order.provider === 'mock') {
      if (!isTestPaymentProvider()) return fail('Test payments are disabled.', 403);
      if (body.mockOutcome === 'fail') {
        await store.markOrderFailed(order.id);
        return fail('Payment failed.', 402);
      }
      if (body.mockOutcome !== 'success') return fail('Invalid test payment request.', 400);
      const result = await store.markOrderPaid(order.id, `mock_payment_${order.id}`);
      if (!result) return fail('Order not found.', 404);
      await grantAccess(result.order);
      return NextResponse.json({ ok: true });
    }

    return fail('Unknown payment provider for this order.', 400);
  } catch (error) {
    console.error('[payments/verify] Failed:', error);
    return fail('Could not verify the payment. Please try again.', 500);
  }
}

async function grantAccess(order: OrderRecord): Promise<void> {
  const store = getStore();
  // Entitlement is scoped to the product on this order only.
  await store.createEnrollment(order.userId, order.id, order.productId);
  if (!isSupabaseMode()) {
    // Local preview mode: the verified payer becomes the signed-in student.
    await setLocalSession(order.userId);
  }
}
