import { oneShotChapters, oneShotTitle } from '@/config/oneShotCourse';
import { getProductComparePriceInr, getProductPriceInr } from '@/config/products';
import { formatInr, site } from '@/config/site';
import { getSessionUser } from '@/lib/auth';
import { isSupabaseMode } from '@/lib/env';
import { getPaymentProvider } from '@/lib/payments';
import { getProgressMap, hasOneShotAccess } from '@/lib/access';
import { getStore } from '@/lib/store';
import { OneShotView } from '@/components/oneShot/OneShotView';
import { OneShotLanding } from '@/components/oneShot/OneShotLanding';
import { Wordmark } from '@/components/ui/Wordmark';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'One-Shot Course — one focused lesson per chapter' };

export default async function OneShotPage({
  searchParams,
}: {
  searchParams: Promise<{ chapter?: string }>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();

  const price = getProductPriceInr('one_shot_course');
  const comparePrice = getProductComparePriceInr('one_shot_course');
  const priceLabel = formatInr(price);
  const comparePriceLabel = comparePrice ? formatInr(comparePrice) : null;
  const discountLabel = comparePrice && comparePrice > price ? `${formatInr(comparePrice - price)} OFF` : null;

  // Purchased students go straight into the player view.
  const hasAccess = user ? await hasOneShotAccess(user.id) : false;

  let initialChapterId = oneShotChapters[0].id;
  let progress: Record<string, { completedAt: string | null }> = {};
  if (hasAccess && user) {
    const requested =
      params.chapter && oneShotChapters.some((chapter) => chapter.id === params.chapter) ? params.chapter : '';
    const progressMap = await getProgressMap(user.id);
    progress = Object.fromEntries(
      Object.entries(progressMap)
        .filter(([lessonId]) => oneShotChapters.some((chapter) => chapter.id === lessonId))
        .map(([lessonId, record]) => [lessonId, { completedAt: record.completedAt }]),
    );
    if (requested) {
      initialChapterId = requested;
    } else {
      const firstIncomplete = oneShotChapters.find((chapter) => !progress[chapter.id]?.completedAt);
      initialChapterId = (firstIncomplete ?? oneShotChapters[0]).id;
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-5">
          <Wordmark />
          <nav aria-label="Main" className="flex items-center gap-4">
            <a href="/" className="text-[13px] text-muted hover:text-ink">
              All courses
            </a>
            {user && (
              <a href="/learn" className="btn-secondary px-3.5 py-1.5 text-[13px]">
                My courses
              </a>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {hasAccess ? (
          <OneShotView
            chapters={oneShotChapters}
            progress={progress}
            initialChapterId={initialChapterId}
          />
        ) : (
          <OneShotLanding
            chapters={oneShotChapters}
            productId="one_shot_course"
            priceLabel={priceLabel}
            comparePriceLabel={comparePriceLabel}
            discountLabel={discountLabel}
            courseTitle={oneShotTitle}
            isSignedIn={user !== null}
            supabaseMode={isSupabaseMode()}
            paymentProvider={getPaymentProvider()}
            userName={user?.name ?? ''}
            userEmail={user?.email ?? ''}
          />
        )}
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
