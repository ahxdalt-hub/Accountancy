'use client';

import { useEffect, useState } from 'react';
import type { Chapter } from '@/config/course';
import type { ProductId } from '@/config/products';
import { CheckoutDialog } from './CheckoutDialog';
import { PreviewModal } from './PreviewModal';
import { CourseOutline } from './CourseOutline';
import { PlayIcon, LockIcon } from '@/components/ui/Icons';

export type LandingExperienceProps = {
  chapters: Chapter[];
  productId: ProductId;
  priceLabel: string;
  /** Crossed-out "was" price label, or null when no offer is configured. */
  comparePriceLabel: string | null;
  /** Amount saved label, e.g. "₹79 OFF", or null. */
  discountLabel: string | null;
  courseTitle: string;
  hasAccess: boolean;
  isSignedIn: boolean;
  supabaseMode: boolean;
  paymentProvider: 'razorpay' | 'mock' | 'none';
  userName: string;
  userEmail: string;
  completedLessonIds: string[];
  stats: { chapterCount: number; lessonCount: number };
  /** Where a successful purchase should land. */
  successPath: string;
};

type DialogState = 'none' | 'checkout' | 'signin' | 'preview';

/**
 * Client orchestrator for the full-course landing page: hero CTAs, chapter
 * accordion, preview modal and checkout all share one dialog state.
 */
export function LandingExperience(props: LandingExperienceProps) {
  const [dialog, setDialog] = useState<DialogState>('none');
  const closeDialogs = () => setDialog('none');

  // /learn redirects here with ?signin=1 when a signed-out visitor tries to open their course.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('signin') === '1') {
      setDialog('signin');
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  function handleLessonClick(chapter: Chapter, lessonId: string) {
    if (props.hasAccess) {
      window.location.href = `/learn?chapter=${chapter.id}&lesson=${lessonId}`;
      return;
    }
    // Locked lesson: open the purchase prompt.
    setDialog('checkout');
  }

  return (
    <>
      {/* ── SECTION A: HERO ─────────────────────────────────────────── */}
      <section className="border-b border-line bg-paper">
        <div className="mx-auto max-w-2xl px-5 pb-10 pt-12 sm:pb-14 sm:pt-16">
          <p className="eyebrow">Plus One Accountancy · Kerala Syllabus</p>

          <h1 className="mt-4 font-display text-[34px] font-semibold leading-[1.12] tracking-[-0.015em] text-ink sm:text-[44px]">
            Understand Accountancy.
            <br />
            Chapter by chapter.
          </h1>

          <p className="mt-4 max-w-[52ch] text-[15.5px] leading-relaxed text-ink-soft sm:text-[16.5px]">
            Complete video classes covering your Plus One Accountancy syllabus, explained lesson by lesson.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            {props.hasAccess ? (
              <a href={props.successPath} className="btn-primary px-5 py-3 text-[15px] sm:px-6">
                Continue learning
              </a>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setDialog('checkout')}
                  className="btn-primary px-5 py-3 text-[15px] sm:px-6"
                >
                  <LockIcon className="h-4 w-4" />
                  Get full course access · {props.priceLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setDialog('preview')}
                  className="btn-secondary px-5 py-3 text-[15px]"
                >
                  <PlayIcon className="h-3.5 w-3.5" />
                  Watch free preview
                </button>
              </>
            )}
          </div>

          {props.comparePriceLabel && !props.hasAccess && (
            <p className="mt-3 text-[13px] text-muted">
              <span className="line-through">{props.comparePriceLabel}</span>
              {props.discountLabel && (
                <span className="ml-2 font-medium text-good">{props.discountLabel}</span>
              )}
              <span className="ml-2">· one-time payment</span>
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-1 w-1 rounded-full bg-accent" />
              {props.stats.lessonCount} lessons · {props.stats.chapterCount} chapters
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-1 w-1 rounded-full bg-accent" />
              One-time payment
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-1 w-1 rounded-full bg-accent" />
              Access after purchase
            </span>
          </div>
        </div>
      </section>

      {/* ── SECTION B: COURSE CONTENT ───────────────────────────────── */}
      <section className="mx-auto max-w-2xl px-5 py-10 sm:py-12" id="course">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[20px] font-semibold tracking-[-0.01em] text-ink">
            What&apos;s inside
          </h2>
          {!props.hasAccess && (
            <p className="text-[12.5px] text-muted">
              <LockIcon className="mr-1 inline h-3 w-3 -translate-y-px" />
              Lessons unlock after enrollment
            </p>
          )}
        </div>

        <CourseOutline
          chapters={props.chapters}
          hasAccess={props.hasAccess}
          completedLessonIds={new Set(props.completedLessonIds)}
          onLessonClick={handleLessonClick}
        />
      </section>

      {/* ── Purchase prompt for locked lessons lives in the dialogs below ── */}

      <CheckoutDialog
        open={dialog === 'checkout' || dialog === 'signin'}
        mode={dialog === 'signin' ? 'signin' : 'checkout'}
        onClose={closeDialogs}
        productId={props.productId}
        priceLabel={props.priceLabel}
        courseTitle={props.courseTitle}
        isSignedIn={props.isSignedIn}
        supabaseMode={props.supabaseMode}
        paymentProvider={props.paymentProvider}
        prefillName={props.userName}
        prefillEmail={props.userEmail}
        successPath={props.successPath}
      />

      <PreviewModal open={dialog === 'preview'} onClose={closeDialogs} onBuy={() => setDialog('checkout')} />
    </>
  );
}
