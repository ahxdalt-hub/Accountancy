'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { ProductId } from '@/config/products';
import { Dialog } from '@/components/ui/Dialog';
import { CloseIcon, CheckCircleIcon, LockIcon, SpinnerIcon } from '@/components/ui/Icons';

export type CheckoutDialogProps = {
  open: boolean;
  onClose: () => void;
  /** 'checkout' collects details + pays. 'signin' signs an existing student in. */
  mode: 'checkout' | 'signin';
  /** Which product this checkout purchases. Sent to the server; the server decides the amount. */
  productId: ProductId;
  priceLabel: string;
  /** Crossed-out "was" price, or null when no offer is configured. */
  comparePriceLabel?: string | null;
  courseTitle: string;
  isSignedIn: boolean;
  supabaseMode: boolean;
  /** Public provider name so the dialog can adapt. Never includes keys. */
  paymentProvider: 'razorpay' | 'mock' | 'none';
  prefillName?: string;
  prefillEmail?: string;
  /** Where a successful purchase should land. */
  successPath?: string;
};

type Step = 'form' | 'paying' | 'success';

type RazorpayCheckoutResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpayCheckoutResponse) => void;
  modal: { ondismiss: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutDialog(props: CheckoutDialogProps) {
  const { open, onClose, mode, productId, priceLabel, courseTitle, isSignedIn, supabaseMode, paymentProvider } = props;
  const successPath = props.successPath ?? '/learn';
  const router = useRouter();

  const [step, setStep] = useState<Step>('form');
  const [name, setName] = useState(props.prefillName ?? '');
  const [email, setEmail] = useState(props.prefillEmail ?? '');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mockOrder, setMockOrder] = useState<string | null>(null);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset transient state each time the dialog opens.
  useEffect(() => {
    if (open) {
      setStep('form');
      setError('');
      setNotice('');
      setMockOrder(null);
      setNeedsPassword(false);
    }
  }, [open, mode]);

  useEffect(() => {
    return () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    };
  }, []);

  function goToCourse() {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
    router.push(successPath);
  }

  async function verify(orderId: string, extra: Record<string, unknown>) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, ...extra }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Payment could not be verified.');
        setStep('form');
        return;
      }
      setStep('success');
      router.refresh();
      redirectTimer.current = setTimeout(() => router.push(successPath), 1400);
    } catch {
      setError('Network error while verifying the payment. Please try again.');
      setStep('form');
    } finally {
      setBusy(false);
    }
  }

  async function startCheckout(event: FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password, productId }),
      });
      const data = (await res.json()) as {
        error?: string;
        alreadyEnrolled?: boolean;
        needsPassword?: boolean;
        needsEmailConfirmation?: boolean;
        needsSignIn?: boolean;
        orderId?: string;
        payment?: {
          provider: string;
          keyId?: string;
          razorpayOrderId?: string;
          amountPaise?: number;
          currency?: string;
          description?: string;
          prefillName?: string;
          prefillEmail?: string;
          prefillPhone?: string;
        };
      };

      if (data.alreadyEnrolled) {
        setStep('success');
        router.refresh();
        redirectTimer.current = setTimeout(() => router.push(successPath), 1400);
        return;
      }
      if (data.needsPassword) {
        setNeedsPassword(true);
        setError(data.error || 'Create a password for your student account.');
        return;
      }
      if (data.needsEmailConfirmation) {
        setNotice(data.error || 'Check your email to confirm your account, then try again.');
        return;
      }
      if (data.needsSignIn) {
        setNotice(data.error || 'This email already has an account. Sign in to continue.');
        return;
      }
      if (!res.ok || !data.orderId || !data.payment) {
        setError(data.error || 'Could not start the checkout. Please try again.');
        return;
      }

      if (data.payment.provider === 'razorpay' && data.payment.keyId && data.payment.razorpayOrderId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setError('Could not load the payment window. Check your connection and try again.');
          return;
        }
        const razorpay = new window.Razorpay({
          key: data.payment.keyId,
          order_id: data.payment.razorpayOrderId,
          amount: data.payment.amountPaise ?? 0,
          currency: data.payment.currency ?? 'INR',
          name: 'Plus One Accountancy',
          description: data.payment.description ?? courseTitle,
          prefill: {
            name: data.payment.prefillName ?? name,
            email: data.payment.prefillEmail ?? email,
            contact: data.payment.prefillPhone ?? phone,
          },
          theme: { color: '#2B587C' },
          handler: (response) => {
            void verify(data.orderId as string, response);
          },
          modal: {
            ondismiss: () => {
              setNotice('Payment window closed before completion. You can try again.');
            },
          },
        });
        razorpay.open();
        return;
      }

      if (data.payment.provider === 'mock') {
        setMockOrder(data.orderId);
        setStep('paying');
        return;
      }

      setError(data.error || 'Online payment is not connected yet.');
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not sign in.');
        return;
      }
      router.refresh();
      onClose();
      router.push('/learn');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const inputDisabled = busy || step === 'success';

  return (
    <Dialog open={open} onClose={onClose} titleId="checkout-title">
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
        <div>
          <h2 id="checkout-title" className="font-display text-[17px] font-semibold text-ink">
            {mode === 'signin' ? 'Sign in' : 'Get course access'}
          </h2>
          {mode === 'checkout' && (
            <p className="mt-0.5 text-[13px] text-muted">
              {courseTitle} · one-time payment of{' '}
              <span className="font-semibold text-ink">{priceLabel}</span>
              {props.comparePriceLabel && <span className="ml-1.5 line-through">{props.comparePriceLabel}</span>}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="btn-quiet -mr-1.5 -mt-1 rounded p-1.5"
        >
          <CloseIcon className="h-[18px] w-[18px]" />
        </button>
      </div>

      {mode === 'signin' ? (
        <form onSubmit={signIn} className="space-y-3.5 px-5 py-5">
          <div>
            <label htmlFor="si-email" className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              Email
            </label>
            <input
              id="si-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
              placeholder="you@example.com"
            />
          </div>
          {supabaseMode && (
            <div>
              <label htmlFor="si-password" className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                Password
              </label>
              <input
                id="si-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field"
              />
            </div>
          )}
          {!supabaseMode && (
            <p className="text-[12.5px] leading-relaxed text-muted">
              Sign in with the email you used at checkout.
            </p>
          )}
          {error && <p className="text-[13px] font-medium text-[#A33B2E]">{error}</p>}
          {notice && <p className="text-[13px] font-medium text-notice">{notice}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 text-[14.5px]">
            {busy ? <SpinnerIcon className="h-4 w-4 animate-spin" /> : 'Sign in'}
          </button>
        </form>
      ) : step === 'success' ? (
        <div className="flex flex-col items-center px-5 py-10 text-center">
          <CheckCircleIcon className="h-11 w-11 text-good" />
          <p className="mt-3 font-display text-[18px] font-semibold text-ink">You&apos;re enrolled</p>
          <p className="mt-1 text-[13.5px] text-muted">Taking you to your course…</p>
          <button type="button" onClick={goToCourse} className="btn-secondary mt-5 px-4 py-2 text-[13.5px]">
            Go to course now
          </button>
        </div>
      ) : step === 'paying' && mockOrder ? (
        <div className="space-y-4 px-5 py-5">
          <div className="rounded border border-notice-line bg-notice-soft px-3.5 py-3 text-[13px] leading-relaxed text-notice">
            <strong className="font-semibold">Test payment mode.</strong> No real money is involved. Use these
            buttons to simulate the payment result.
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => verify(mockOrder, { mockOutcome: 'success' })}
              className="btn-primary w-full py-2.5 text-[14.5px]"
            >
              {busy ? <SpinnerIcon className="h-4 w-4 animate-spin" /> : `Pay ${priceLabel} (test)`}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => verify(mockOrder, { mockOutcome: 'fail' })}
              className="btn-secondary w-full py-2.5 text-[13.5px]"
            >
              Simulate failed payment
            </button>
          </div>
          {error && <p className="text-[13px] font-medium text-[#A33B2E]">{error}</p>}
        </div>
      ) : (
        <form onSubmit={startCheckout} className="space-y-3.5 px-5 py-5">
          {paymentProvider === 'none' && !isSignedIn && (
            <div className="flex items-start gap-2.5 rounded border border-notice-line bg-notice-soft px-3.5 py-3 text-[13px] leading-relaxed text-notice">
              <LockIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Online payment is not connected yet. Details below are wired for when it goes live.</span>
            </div>
          )}
          {!isSignedIn && (
            <div>
              <label htmlFor="co-name" className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                Full name
              </label>
              <input
                id="co-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="field"
                placeholder="Your name"
              />
            </div>
          )}
          <div>
            <label htmlFor="co-email" className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              Email
              {isSignedIn && <span className="ml-1 font-normal text-muted">— your course access goes here</span>}
            </label>
            <input
              id="co-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
              placeholder="you@example.com"
            />
          </div>
          {!isSignedIn && (
            <div>
              <label htmlFor="co-phone" className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                Phone <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="co-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="field"
                placeholder="+91"
              />
            </div>
          )}
          {needsPassword && !isSignedIn && (
            <div>
              <label htmlFor="co-password" className="mb-1.5 block text-[13px] font-medium text-ink-soft">
                Create a password
              </label>
              <input
                id="co-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field"
                placeholder="At least 8 characters"
              />
              <p className="mt-1.5 text-[12.5px] text-muted">
                This creates your student account so you can return to the course anytime.
              </p>
            </div>
          )}
          {error && <p className="text-[13px] font-medium text-[#A33B2E]">{error}</p>}
          {notice && <p className="text-[13px] font-medium text-notice">{notice}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 text-[14.5px]">
            {busy ? (
              <SpinnerIcon className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <LockIcon className="h-4 w-4" />
                Continue to pay {priceLabel}
              </>
            )}
          </button>
          <p className="text-center text-[12px] leading-relaxed text-muted">
            One-time payment. Access is unlocked after the payment is verified.
          </p>
        </form>
      )}
    </Dialog>
  );
}
