import { Wordmark } from '@/components/ui/Wordmark';

export default function HomeLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-5">
          <Wordmark />
          <div className="hidden sm:flex items-center gap-4">
            {[1, 2, 3].map((i) => (
              <a
                key={i}
                href="#courses"
                className="h-5 w-20 rounded-full bg-line/60 animate-pulse"
              />
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero skeleton */}
        <section className="border-b border-line bg-paper">
          <div className="mx-auto max-w-4xl px-5 pb-10 pt-12 sm:pb-12 sm:pt-16">
            <div className="h-5 w-48 rounded-full bg-line/60 animate-pulse mb-4" />
            <div className="h-10 w-[30ch] rounded-full bg-line/60 animate-pulse mb-4" />
            <div className="h-6 w-[50ch] rounded-full bg-line/60 animate-pulse" />
          </div>
        </section>

        {/* Course cards skeleton */}
        <section aria-label="Courses" id="courses" className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            {[1, 2].map((i) => (
              <article
                key={i}
                className="flex flex-col rounded-lg border border-line bg-surface shadow-panel p-5 sm:p-6"
              >
                <div className="h-24 rounded-lg bg-surface-muted mb-4 animate-pulse" />
                <div className="h-6 w-3/4 rounded-full bg-line/60 animate-pulse mb-2" />
                <div className="h-4 w-1/2 rounded-full bg-line/60 animate-pulse" />
                <div className="mt-auto">
                  <div className="h-8 w-24 rounded-full bg-line/60 animate-pulse" />
                </div>
              </article>
            ))}
            {[1, 2].map((i) => (
              <article
                key={`b${i}`}
                className="flex flex-col rounded-lg border border-line bg-surface shadow-panel p-5 sm:p-6"
              >
                <div className="h-24 rounded-lg bg-surface-muted mb-4 animate-pulse" />
                <div className="h-6 w-3/4 rounded-full bg-line/60 animate-pulse mb-2" />
                <div className="h-4 w-1/2 rounded-full bg-line/60 animate-pulse" />
                <div className="mt-auto">
                  <div className="h-8 w-24 rounded-full bg-line/60 animate-pulse" />
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
