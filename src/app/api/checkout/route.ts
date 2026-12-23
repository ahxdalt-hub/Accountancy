import { NextResponse } from 'next/server';
import { getCourseTitleForProduct, getProduct, getProductAmountPaise, products, type ProductId } from '@/config/products';
import { getSessionUser, setLocalSession } from '@/lib/auth';
import { isSupabaseMode } from '@/lib/env';
import { getPaymentProvider } from '@/lib/payments';
import { createRazorpayOrder, getRazorpayConfig } from '@/lib/payments/razorpay';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Body = { name?: string; email?: string; phone?: string; password?: string; productId?: string };

function fail(error: string, status: number, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error, ...extra }, { status });
}

function resolveProductId(raw: string | undefined): ProductId {
  return raw && raw in products ? (raw as ProductId) : 'full_course';
}

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return fail('Invalid request.', 400);
  }

  const name = (body.name ?? '').trim();
  const email = (body.email ?? '').trim().toLowerCase();
  const phone = (body.phone ?? '').trim() || null;
  const password = body.password ?? '';
  const productId = resolveProductId(body.productId);
  const product = getProduct(productId);
  if (!product) return fail('Unknown product.', 400);

  if (name.length < 2 || name.length > 80) return fail('Enter your full name.', 400);
  if (!EMAIL_RE.test(email)) return fail('Enter a valid email address.', 400);
  if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone)) return fail('Enter a valid phone number.', 400);

  const provider = getPaymentProvider();
  if (provider === 'none') {
    return fail('Online payment is not connected yet. Please check back soon.', 503);
  }

  const store = getStore();

  try {
    let user = await getSessionUser();

    // Supabase mode: the student needs a real account before an order is tied to them.
    if (!user && isSupabaseMode()) {
      if (password.length < 8) {
        return fail('Enter a password of at least 8 characters to create your student account.', 400, {
          needsPassword: true,
        });
      }
      const supabase = await createSupabaseServerClient();
      if (!supabase) return fail('Accounts are not configured.', 500);

      const signIn = await supabase.auth.signInWithPassword({ email, password });
      if (signIn.data.user && signIn.data.session) {
        user = {
          id: signIn.data.user.id,
          email: signIn.data.user.email ?? email,
          name: name || (signIn.data.user.user_metadata?.full_name as string | undefined) || email.split('@')[0],
        };
      } else {
        const signUp = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name, phone } },
        });
        if (signUp.error) {
          const message = signUp.error.message.toLowerCase();
          if (message.includes('already') || message.includes('registered')) {
            return fail('This email already has an account. Enter your correct password to sign in.', 400, {
              needsPassword: true,
            });
          }
          return fail('Could not create your account. Please try again.', 400);
        }
        if (!signUp.data.session || !signUp.data.user) {
          return fail('Check your email to confirm your account, then return to checkout.', 409, {
            needsEmailConfirmation: true,
          });
        }
        user = { id: signUp.data.user.id, email, name };
      }
    }

    // Local preview mode: find or create the student record by email.
    if (!user) {
      const existing = await store.findUserByEmail(email);
      if (existing) {
        return fail('This email already has an account. Sign in to continue.', 409, { needsSignIn: true });
      }
      const created = await store.findOrCreateUser({ email, name, phone });
      user = { id: created.id, email: created.email, name: created.name };
    }

    // Duplicate purchase guard: this product only (the other product stays buyable).
    const enrollments = await store.getEnrollmentsByUserId(user.id);
    if (enrollments.some((e) => e.productId === productId)) {
      return NextResponse.json({ alreadyEnrolled: true }, { status: 409 });
    }

    // Server decides the amount from the product catalog. The client never sends a price.
    const amountPaise = getProductAmountPaise(productId);

    if (provider === 'razorpay') {
      const config = getRazorpayConfig();
      if (!config) return fail('Online payment is not connected yet.', 503);
      const order = await store.createOrder({
        userId: user.id,
        email,
        name,
        phone,
        productId,
        amountPaise,
        currency: 'INR',
        provider: 'razorpay',
        providerOrderId: null,
      });
      try {
        const rzpOrder = await createRazorpayOrder({
          amountPaise,
          receipt: order.id.replace(/-/g, '').slice(0, 40),
          notes: { internalOrderId: order.id, userId: user.id, productId },
        });
        await store.attachProviderOrderId(order.id, rzpOrder.id);
        return NextResponse.json({
          orderId: order.id,
          payment: {
            provider: 'razorpay',
            keyId: config.keyId,
            razorpayOrderId: rzpOrder.id,
            amountPaise,
            currency: 'INR',
            description: getCourseTitleForProduct(productId),
            prefillName: name,
            prefillEmail: email,
            prefillPhone: phone ?? '',
          },
        });
      } catch (error) {
        console.error('[checkout] Razorpay order failed:', error);
        await store.markOrderFailed(order.id);
        return fail('Could not start the payment. Please try again.', 502);
      }
    }

    // Test payments (PAYMENT_PROVIDER=mock, local development only).
    const order = await store.createOrder({
      userId: user.id,
      email,
      name,
      phone,
      productId,
      amountPaise,
      currency: 'INR',
      provider: 'mock',
      providerOrderId: null,
    });
    await store.attachProviderOrderId(order.id, `mock_${order.id}`);
    return NextResponse.json({
      orderId: order.id,
      payment: { provider: 'mock', amountPaise, currency: 'INR' },
    });
  } catch (error) {
    console.error('[checkout] Failed:', error);
    return fail('Something went wrong. Please try again.', 500);
  }
}

// Keep the import used for type safety of local sessions in verify route.
export type { Body as CheckoutBody };
void setLocalSession;
