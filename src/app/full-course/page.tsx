import { chapters, courseStats, courseTitle } from '@/config/course';
import { getProductComparePriceInr, getProductPriceInr } from '@/config/products';
import { formatInr, site } from '@/config/site';
import { getSessionUser } from '@/lib/auth';
import { isSupabaseMode } from '@/lib/env';
import { getPaymentProvider } from '@/lib/payments';
import { getStore } from '@/lib/store';
import { LandingExperience } from '@/components/landing/LandingExperience';
import { Wordmark } from '@/components/ui/Wordmark';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Full Course — chapter-wise video classes' };

export default async function FullCoursePage() {
  const user = await getSessionUser();
  const enrollments = user ? await getStore().getEnrollmentsByUserId(user.id) : [];
  const hasAccess = enrollments.some((e) => e.productId === 'full_course');
  const progress = hasAccess && user ? await getStore().getProgress(user.id) : [];
  const completedLessonIds = progress.filter((p) => p.completedAt).map((p) => p.lessonId);

  const price = getProductPriceInr('full_course');
  const comparePrice = getProductComparePriceInr('full_course');
  const priceLabel = formatInr(price);
  const comparePriceLabel = comparePrice ? formatInr(comparePrice) : null;
  const discountLabel =
    comparePrice && comparePrice > price ? `${formatInr(comparePrice - price)} OFF` : null;

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Compact top bar */}
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-5">
          <Wordmark />
          <nav aria-label="Main" className="flex items-center gap-4">
            <a href="/" className="text-[13px] text-muted hover:text-ink">
              All courses
            </a>
            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-[13px] text-muted sm:inline">
                  {hasAccess ? 'Enrolled' : 'Signed in'}
                </span>
                <a href="/learn" className="btn-secondary px-3.5 py-1.5 text-[13px]">
                  My course
                </a>
              </div>
            ) : (
              <a href="#course" className="text-[13px] text-ink-soft hover:text-ink">
                See course content
              </a>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <LandingExperience
          chapters={chapters}
          productId="full_course"
          priceLabel={priceLabel}
          comparePriceLabel={comparePriceLabel}
          discountLabel={discountLabel}
          courseTitle={courseTitle}
          hasAccess={hasAccess}
          isSignedIn={user !== null}
          supabaseMode={isSupabaseMode()}
          paymentProvider={getPaymentProvider()}
          userName={user?.name ?? ''}
          userEmail={user?.email ?? ''}
          completedLessonIds={completedLessonIds}
          stats={{ chapterCount: courseStats.chapterCount, lessonCount: courseStats.lessonCount }}
          successPath="/learn"
        />
      </main>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-2xl flex-col gap-2 px-5 py-6 text-[12.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. Independent course for Kerala Plus One students.</p>
          {site.supportEmail && (
            <a href={`mailto:${site.supportEmail}`} className="hover:text-ink">
              {site.supportEmail}
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}
