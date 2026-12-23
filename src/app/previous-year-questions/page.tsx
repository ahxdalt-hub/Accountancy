import Link from 'next/link';
import { pyqChapters, pyqPage } from '@/config/pyq';
import { site } from '@/config/site';
import { Wordmark } from '@/components/ui/Wordmark';
import { PdfIcon, ArrowRightIcon } from '@/components/ui/Icons';
import { DocStack } from '@/components/previous-year-questions/DocStack';

export const dynamic = 'force-static';

export const metadata = {
  title: 'Free Plus One Accountancy Previous Year Question Papers | Kerala Syllabus',
  description:
    'Download and practise free chapter-wise previous-year question papers for all nine chapters of Kerala Plus One Accountancy.',
  alternates: { canonical: '/previous-year-questions' },
  openGraph: {
    title: 'Free Plus One Accountancy Previous Year Question Papers | Kerala Syllabus',
    description:
      'Download and practise free chapter-wise previous-year question papers for all nine chapters of Kerala Plus One Accountancy.',
    url: '/previous-year-questions',
  },
};

/** Small hero stat chip, e.g. "09 Chapters". */
function HeroStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5 rounded-md border border-line bg-surface px-3 py-2">
      <span className="font-display text-[15px] font-semibold leading-none text-ink">{value}</span>
      <span className="text-[11.5px] font-medium leading-none text-muted">{label}</span>
    </div>
  );
}

/**
 * Free study resource: nine chapter-wise PYQ PDFs.
 * Real anchor links to the exact hosted PDFs — no auth, no payment, no
 * redirect pages; the browser's native viewer handles read/download/print.
 * Entrance animation is pure CSS (staggered .animate-rise) and the only
 * client JS on the page is the DocStack pointer-tilt, desktop-only.
 */
export default function PreviousYearQuestionsPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-5 lg:max-w-5xl">
          <Wordmark />
          <nav aria-label="Main">
            <Link href="/" className="text-[13px] text-muted hover:text-ink">
              All courses
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* ── Hero ─────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden border-b border-line bg-paper">
          <div aria-hidden className="paper-grid absolute inset-0 opacity-70" />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-accent-soft/50 blur-3xl"
          />

          <div className="relative mx-auto max-w-2xl px-5 pb-10 pt-10 sm:pb-14 sm:pt-16 lg:max-w-5xl">
            <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
              <div>
                <p className="eyebrow animate-rise" style={{ animationDelay: '0ms' }}>
                  Plus One Accountancy · Free Study Resource
                </p>
                <h1
                  className="animate-rise mt-4 font-display text-[32px] font-semibold leading-[1.12] tracking-[-0.015em] text-ink sm:text-[44px]"
                  style={{ animationDelay: '60ms' }}
                >
                  Practice smarter.
                  <br />
                  <span className="text-accent">Chapter by chapter.</span>
                </h1>
                <p
                  className="animate-rise mt-4 max-w-[52ch] text-[15px] leading-relaxed text-ink-soft sm:text-[16.5px]"
                  style={{ animationDelay: '120ms' }}
                >
                  {pyqPage.description}
                </p>

                <div
                  className="animate-rise mt-6 flex flex-wrap items-center gap-2"
                  style={{ animationDelay: '180ms' }}
                >
                  <HeroStat value="09" label="Chapters" />
                  <HeroStat value="09" label="PDF Documents" />
                  <HeroStat value="100%" label="Free" />
                </div>

                <div className="animate-rise mt-6" style={{ animationDelay: '240ms' }}>
                  <a
                    href="#chapters"
                    className="btn-primary px-5 py-3 text-[14px] sm:text-[14.5px]"
                  >
                    Browse Chapters
                    <span aria-hidden className="text-[15px] leading-none">↓</span>
                  </a>
                </div>
              </div>

              {/* 3D document illustration (hidden on small phones) */}
              <div className="animate-rise hidden min-[420px]:block" style={{ animationDelay: '160ms' }}>
                <DocStack />
              </div>
            </div>
          </div>
        </section>

        {/* ── Chapter library ──────────────────────────────────────── */}
        <section
          aria-labelledby="chapters-heading"
          id="chapters"
          className="scroll-mt-6 mx-auto max-w-2xl px-5 py-10 sm:py-14 lg:max-w-5xl"
        >
          <p className="eyebrow animate-rise">The Question Paper Library</p>
          <h2
            id="chapters-heading"
            className="animate-rise mt-2 font-display text-[24px] font-semibold leading-tight tracking-[-0.01em] text-ink sm:text-[30px]"
            style={{ animationDelay: '60ms' }}
          >
            Choose your chapter.
          </h2>
          <p
            className="animate-rise mt-2 text-[14.5px] leading-relaxed text-ink-soft sm:text-[15.5px]"
            style={{ animationDelay: '120ms' }}
          >
            Nine chapters. Nine dedicated question papers. Completely free.
          </p>

          <ol className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4">
            {pyqChapters.map((chapter, index) => (
              <li
                key={chapter.id}
                className="animate-rise"
                style={{ animationDelay: `${Math.min(160 + index * 45, 560)}ms` }}
              >
                <article className="group relative flex h-full items-start gap-3.5 rounded-lg border border-line bg-surface p-4 shadow-panel transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_8px_22px_-10px_rgba(20,32,43,0.18)] sm:items-center sm:gap-4 sm:p-5">
                  {/* Layered PDF document thumbnail */}
                  <div
                    aria-hidden
                    className="relative mt-0.5 h-11 w-10 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 sm:mt-0"
                  >
                    <div className="absolute left-1.5 top-1 h-9 w-7 rotate-[7deg] rounded-[3px] border border-line bg-paper" />
                    <div className="absolute left-0 top-0 grid h-9 w-7 place-items-center rounded-[3px] border border-line-strong bg-surface shadow-[0_2px_5px_rgba(20,32,43,0.1)]">
                      <span className="rounded-[2px] bg-[#C0392B] px-[3px] py-px text-[6.5px] font-bold tracking-[0.1em] text-white">
                        PDF
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-medium tracking-[0.08em] text-accent">
                        CH {String(chapter.number).padStart(2, '0')}
                      </span>
                      <span className="rounded-full bg-good-soft px-1.5 py-px text-[10px] font-semibold text-good">
                        Free
                      </span>
                    </div>
                    <h3 className="mt-1 text-[14.5px] font-semibold leading-snug tracking-[-0.005em] text-ink sm:text-[15px]">
                      {chapter.title}
                    </h3>
                    <p className="mt-0.5 text-[12px] leading-snug text-muted">
                      Previous-year question paper
                    </p>
                  </div>

                  <a
                    href={chapter.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View Question Paper — Chapter ${String(chapter.number).padStart(2, '0')}: ${chapter.title} (opens PDF in a new tab)`}
                    className="btn-secondary shrink-0 self-stretch gap-1.5 px-3 py-2 text-[12.5px] sm:self-center sm:px-4 sm:text-[13px]"
                  >
                    <PdfIcon className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">View Question Paper</span>
                    <span className="sm:hidden">View PDF</span>
                    <ArrowRightIcon className="h-3 w-3 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </a>
                </article>
              </li>
            ))}
          </ol>

          <div
            className="animate-rise mt-8 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center"
            style={{ animationDelay: '600ms' }}
          >
            <p className="text-[12.5px] leading-relaxed text-muted">
              Papers open in a new tab — download or print them with your browser&apos;s PDF controls.
            </p>
            <Link href="/" className="btn-secondary shrink-0 px-4 py-2 text-[13px]">
              Back to Home
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-2xl flex-col gap-2 px-5 py-6 text-[12.5px] text-muted sm:flex-row sm:items-center sm:justify-between lg:max-w-5xl">
          <p>© {new Date().getFullYear()} {site.name}. Independent course for Kerala Plus One students.</p>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-ink">
              Back to homepage
            </Link>
            {site.supportEmail && (
              <a href={`mailto:${site.supportEmail}`} className="hover:text-ink">
                {site.supportEmail}
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
