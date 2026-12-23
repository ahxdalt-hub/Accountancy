'use client';

import { useState } from 'react';
import type { OneShotChapter } from '@/config/oneShotCourse';
import type { ProductId } from '@/config/products';
import { CheckoutDialog } from '@/components/landing/CheckoutDialog';
import { LockIcon, CheckIcon } from '@/components/ui/Icons';

export type OneShotLandingProps = {
  chapters: OneShotChapter[];
  productId: ProductId;
  priceLabel: string;
  /** Crossed-out "was" price label, or null. */
  comparePriceLabel: string | null;
  /** Amount saved label, e.g. "₹67 OFF", or null. */
  discountLabel: string | null;
  courseTitle: string;
  isSignedIn: boolean;
  supabaseMode: boolean;
  paymentProvider: 'razorpay' | 'mock' | 'none';
  userName: string;
  userEmail: string;
};

/**
 * Pre-purchase One-Shot page: hero, pricing and the nine locked chapters.
 * Lessons stay locked until a verified one_shot_course purchase unlocks them.
 */
export function OneShotLanding(props: OneShotLandingProps) {
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  return (
    <>
      {/* ── HERO ─────────────────────────────────────────────────────── */}
      <section className="border-b border-line bg-paper">
        <div className="mx-auto max-w-2xl px-5 pb-10 pt-12 sm:pb-12 sm:pt-16">
          <p className="eyebrow">Plus One Accountancy · One-Shot Course</p>

          <h1 className="mt-4 font-display text-[34px] font-semibold leading-[1.12] tracking-[-0.015em] text-ink sm:text-[44px]">
            One chapter.
            <br />
            One focused lesson.
          </h1>

          <p className="mt-4 max-w-[52ch] text-[15.5px] leading-relaxed text-ink-soft sm:text-[16.5px]">
            Revise all nine chapters of Plus One Accountancy through focused one-shot video classes.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="btn-primary px-5 py-3 text-[15px] sm:px-6"
            >
              <LockIcon className="h-4 w-4" />
              Get One-Shot Access · {props.priceLabel}
            </button>
            <a href="/" className="btn-secondary px-5 py-3 text-center text-[15px]">
              Back to All Courses
            </a>
          </div>

          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
            <span className="font-display text-[26px] font-semibold leading-none text-ink">
              {props.priceLabel}
            </span>
            {props.comparePriceLabel && (
              <span className="text-[14px] text-muted line-through">{props.comparePriceLabel}</span>
            )}
            {props.discountLabel && (
              <span className="rounded-sm bg-good-soft px-1.5 py-0.5 text-[12px] font-medium text-good">
                {props.discountLabel}
              </span>
            )}
            <span className="text-[12.5px] text-muted">· one-time payment</span>
          </div>
        </div>
      </section>

      {/* ── CHAPTER LIST ─────────────────────────────────────────────── */}
      <section className="mx-auto max-w-2xl px-5 py-10 sm:py-12">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[20px] font-semibold tracking-[-0.01em] text-ink">
            The nine one-shot lessons
          </h2>
          <p className="text-[12.5px] text-muted">
            <LockIcon className="mr-1 inline h-3 w-3 -translate-y-px" />
            Unlock after purchase
          </p>
        </div>

        <ol className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-panel">
          {props.chapters.map((chapter) => (
            <li key={chapter.id}>
              <div className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-sm border border-line-strong bg-paper font-mono text-[11.5px] font-medium text-ink-soft">
                  {String(chapter.number).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-medium leading-snug text-ink">
                    {chapter.title}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-muted">One-shot lesson</span>
                </span>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-paper text-muted">
                  <LockIcon className="h-3.5 w-3.5" />
                </span>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 rounded-lg border border-line bg-surface p-5 shadow-panel">
          <ul className="space-y-2.5">
            {[
              '9 chapter-wise one-shot videos',
              'One video per chapter',
              'Quick revision before exams',
              'One-time payment',
              'Access after successful purchase',
            ].map((feature) => (
              <li key={feature} className="flex items-start gap-2.5 text-[13.5px] leading-snug text-ink-soft">
                <CheckIcon className="mt-[3px] h-3.5 w-3.5 shrink-0 text-accent" />
                {feature}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="btn-primary mt-5 w-full py-3 text-[14.5px]"
          >
            Get One-Shot Access · {props.priceLabel}
          </button>
        </div>
      </section>

      <CheckoutDialog
        open={checkoutOpen}
        mode="checkout"
        onClose={() => setCheckoutOpen(false)}
        productId={props.productId}
        priceLabel={props.priceLabel}
        courseTitle={props.courseTitle}
        isSignedIn={props.isSignedIn}
        supabaseMode={props.supabaseMode}
        paymentProvider={props.paymentProvider}
        prefillName={props.userName}
        prefillEmail={props.userEmail}
        successPath="/one-shot"
      />
    </>
  );
}
