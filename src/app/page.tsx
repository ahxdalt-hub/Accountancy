import Link from 'next/link';
import { getProductComparePriceInr, getProductPriceInr, productList } from '@/config/products';
import { formatInr, site } from '@/config/site';
import { getSessionUser } from '@/lib/auth';
import { getStore } from '@/lib/store';
import { Wordmark } from '@/components/ui/Wordmark';
import { CheckIcon, ArrowRightIcon, PlayIcon } from '@/components/ui/Icons';

export const dynamic = 'force-dynamic';

/** Card CTA target per product. Full Course keeps its existing page; One-Shot has its own. */
const productHrefs = {
  full_course: '/full-course',
  one_shot_course: '/one-shot',
} as const;

const productCtaLabels = {
  full_course: 'Explore Full Course',
  one_shot_course: 'Explore One-Shot Course',
} as const;

export default async function HomePage() {
  const user = await getSessionUser();
  const enrollments = user ? await getStore().getEnrollmentsByUserId(user.id) : [];
  const ownedProductIds = new Set(enrollments.map((e) => e.productId));

  return (
    <div className="flex min-h-dvh flex-col">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-5">
          <Wordmark />
          <nav aria-label="Main">
            {user ? (
              <Link href="/learn" className="btn-secondary px-3.5 py-1.5 text-[13px]">
                My courses
              </Link>
            ) : (
              <a href="#courses" className="text-[13px] text-ink-soft hover:text-ink">
                Browse courses
              </a>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* ── Hero ─────────────────────────────────────────────────── */}
        <section className="border-b border-line bg-paper">
          <div className="mx-auto max-w-4xl px-5 pb-10 pt-12 sm:pb-12 sm:pt-16">
            <p className="eyebrow">Plus One Accountancy · Kerala Syllabus</p>
            <h1 className="mt-4 max-w-[16ch] font-display text-[34px] font-semibold leading-[1.12] tracking-[-0.015em] text-ink sm:text-[46px]">
              Learn Accountancy your way.
            </h1>
            <p className="mt-4 max-w-[54ch] text-[15.5px] leading-relaxed text-ink-soft sm:text-[16.5px]">
              Choose between complete chapter-wise classes or quick one-shot revision lessons for Plus One
              Accountancy.
            </p>
          </div>
        </section>

        {/* ── Product selection ────────────────────────────────────── */}
        <section aria-label="Courses" id="courses" className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            {productList.map((product) => {
              const owned = ownedProductIds.has(product.id);
              const comparePrice = getProductComparePriceInr(product.id);
              const discount = comparePrice ? comparePrice - product.priceInr : null;
              const href = productHrefs[product.id];

              return (
                <article
                  key={product.id}
                  className="flex flex-col rounded-lg border border-line bg-surface shadow-panel transition-shadow duration-200 hover:shadow-[0_4px_16px_-6px_rgba(20,32,43,0.12)]"
                >
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-display text-[19px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                        {product.name}
                      </h2>
                      {owned && (
                        <span className="mt-0.5 shrink-0 rounded-full bg-good-soft px-2 py-0.5 text-[11px] font-medium text-good">
                          Enrolled
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{product.description}</p>

                    {/* Pricing */}
                    <div className="mt-5 flex items-baseline gap-2.5">
                      <span className="font-display text-[28px] font-semibold leading-none tracking-[-0.01em] text-ink">
                        {formatInr(product.priceInr)}
                      </span>
                      {comparePrice && (
                        <span className="text-[14px] text-muted line-through">{formatInr(comparePrice)}</span>
                      )}
                      {discount !== null && (
                        <span className="rounded-sm bg-good-soft px-1.5 py-0.5 text-[11.5px] font-medium text-good">
                          {formatInr(discount)} OFF
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12px] text-muted">One-time payment</p>

                    {/* Features */}
                    <ul className="mt-5 space-y-2 border-t border-line pt-5">
                      {product.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2.5 text-[13.5px] leading-snug text-ink-soft">
                          <CheckIcon className="mt-[3px] h-3.5 w-3.5 shrink-0 text-accent" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    {/* CTA — the only navigation affordance, per product */}
                    <div className="mt-6 pt-1">
                      <Link
                        href={href}
                        className={`${
                          product.id === 'full_course' ? 'btn-primary' : 'btn-secondary'
                        } w-full px-5 py-3 text-[14.5px]`}
                      >
                        {productCtaLabels[product.id]}
                        <ArrowRightIcon className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="mt-6 flex items-center gap-2 text-[12.5px] text-muted">
            <PlayIcon className="h-3 w-3 text-muted" />
            Not sure yet? Each course page lists every chapter before you pay.
          </p>
        </section>
      </main>

      {/* ── Footer ─────────────────────────────────────────────────── */}
      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-4xl flex-col gap-2 px-5 py-6 text-[12.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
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
