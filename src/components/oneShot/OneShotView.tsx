'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { OneShotChapter } from '@/config/oneShotCourse';
import { findAdjacentOneShotChapters } from '@/config/oneShotCourse';
import { VideoPlayer } from '@/components/ui/VideoPlayer';
import {
  SpinnerIcon,
  CheckIcon,
  PlayIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
} from '@/components/ui/Icons';

export type OneShotViewProps = {
  chapters: OneShotChapter[];
  /** chapterId → completedAt (ISO string or null). Server-provided. */
  progress: Record<string, { completedAt: string | null }>;
  initialChapterId: string;
};

type Playback = { available: boolean; hls?: string | null; mp4?: string | null };

/**
 * One-Shot student dashboard: one focused video per chapter.
 * Playback URLs are fetched per chapter from an authorized API route —
 * the client never receives a video source it has not paid for.
 */
export function OneShotView({ chapters, progress, initialChapterId }: OneShotViewProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(initialChapterId);
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [playbackError, setPlaybackError] = useState('');
  const [loadingPlayback, setLoadingPlayback] = useState(false);
  const [completed, setCompleted] = useState<Set<string>>(
    () => new Set(Object.entries(progress).filter(([, p]) => p.completedAt).map(([id]) => id)),
  );
  const playerAreaRef = useRef<HTMLDivElement>(null);

  const currentIndex = chapters.findIndex((chapter) => chapter.id === selectedId);
  const current = chapters[currentIndex] ?? chapters[0];
  const adjacent = findAdjacentOneShotChapters(current.id);

  const completedCount = completed.size;
  const progressPct = Math.round((completedCount / chapters.length) * 100);

  // Fetch an authorized playback URL whenever the selection changes.
  useEffect(() => {
    let cancelled = false;
    setPlayback(null);
    setPlaybackError('');
    setLoadingPlayback(true);
    fetch(`/api/one-shot/${encodeURIComponent(selectedId)}/playback`)
      .then(async (res) => {
        const data = (await res.json()) as Playback & { error?: string };
        if (cancelled) return;
        if (!res.ok) {
          setPlaybackError(data.error || 'Could not load this lesson.');
        } else {
          setPlayback(data);
        }
      })
      .catch(() => {
        if (!cancelled) setPlaybackError('Network error. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoadingPlayback(false);
      });
    router.replace(`/one-shot?chapter=${selectedId}`, { scroll: false });
    return () => {
      cancelled = true;
    };
  }, [selectedId, router]);

  const toggleComplete = useCallback(
    async (chapterId: string) => {
      const nextCompleted = !completed.has(chapterId);
      setCompleted((prev) => {
        const next = new Set(prev);
        if (nextCompleted) next.add(chapterId);
        else next.delete(chapterId);
        return next;
      });
      try {
        const res = await fetch('/api/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessonId: chapterId, completed: nextCompleted }),
        });
        if (!res.ok) throw new Error('failed');
        router.refresh();
      } catch {
        // Revert optimistic update so the UI never lies.
        setCompleted((prev) => {
          const next = new Set(prev);
          if (nextCompleted) next.delete(chapterId);
          else next.add(chapterId);
          return next;
        });
      }
    },
    [completed, router],
  );

  function goToChapter(chapterId: string) {
    setSelectedId(chapterId);
    playerAreaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8 lg:py-8">
      {/* ── Sidebar: chapters + progress ─────────────────────────────── */}
      <aside className="lg:w-[340px] lg:shrink-0">
        <div className="rounded-lg border border-line bg-surface p-4 shadow-panel">
          <h1 className="font-display text-[15.5px] font-semibold leading-snug text-ink">
            One-Shot Course
          </h1>
          <p className="mt-1 text-[12.5px] text-muted">One focused lesson per chapter.</p>
          <div className="mt-3">
            <div className="flex items-center justify-between text-[12px] text-muted">
              <span>
                {completedCount} of {chapters.length} chapters done
              </span>
              <span className="font-medium tabular-nums text-ink-soft">{progressPct}%</span>
            </div>
            <div
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="One-shot course progress"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <nav aria-label="One-shot chapters" className="mt-4 space-y-1 lg:max-h-[calc(100dvh-18rem)] lg:overflow-y-auto">
          {chapters.map((chapter) => {
            const isSelected = chapter.id === selectedId;
            const isDone = completed.has(chapter.id);
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => goToChapter(chapter.id)}
                aria-current={isSelected ? 'true' : undefined}
                className={`flex w-full items-center gap-2.5 rounded px-2.5 py-2.5 text-left transition-colors ${
                  isSelected ? 'bg-accent-soft font-medium text-accent-ink' : 'text-ink-soft hover:bg-surface-muted'
                }`}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-sm border border-line-strong bg-paper font-mono text-[11px] font-medium text-ink-soft">
                  {String(chapter.number).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13.5px] leading-snug">{chapter.title}</span>
                {isDone ? (
                  <CheckCircleIcon className="h-4 w-4 shrink-0 text-good" />
                ) : (
                  <PlayIcon className={`h-3 w-3 shrink-0 ${isSelected ? 'text-accent' : 'text-muted'}`} />
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* ── Main: video player + lesson controls ─────────────────────── */}
      <main className="min-w-0 flex-1" ref={playerAreaRef}>
        <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-panel">
          <div className="relative aspect-video w-full bg-ink">
            {loadingPlayback ? (
              <div className="grid h-full place-items-center">
                <SpinnerIcon className="h-6 w-6 animate-spin text-white/70" />
              </div>
            ) : playbackError ? (
              <div className="grid h-full place-items-center px-6 text-center">
                <p className="text-[13.5px] text-white/80">{playbackError}</p>
              </div>
            ) : playback?.available && playback.mp4 ? (
              <VideoPlayer
                src={playback.mp4}
                title={current.title}
                onEnded={() => {
                  if (!completed.has(current.id)) void toggleComplete(current.id);
                }}
              />
            ) : (
              <div className="grid h-full place-items-center px-6 text-center">
                <div>
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white/10">
                    <PlayIcon className="h-5 w-5 translate-x-[1px] text-white/80" />
                  </div>
                  <p className="mt-3 text-[14px] font-medium text-white">Video not published yet</p>
                  <p className="mx-auto mt-1 max-w-[38ch] text-[12.5px] leading-relaxed text-white/60">
                    This one-shot lesson is part of your course. The recording will appear here as soon as
                    it&apos;s uploaded.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-line px-4 py-3.5 sm:px-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Chapter {String(current.number).padStart(2, '0')} · One-shot lesson
                </p>
                <h2 className="mt-0.5 truncate font-display text-[17px] font-semibold text-ink">
                  {current.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void toggleComplete(current.id)}
                aria-pressed={completed.has(current.id)}
                className={`btn-quiet shrink-0 rounded px-2.5 py-1.5 text-[12.5px] ${
                  completed.has(current.id) ? 'text-good' : ''
                }`}
              >
                <CheckIcon className="h-3.5 w-3.5" />
                {completed.has(current.id) ? 'Completed' : 'Mark complete'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
              {adjacent.prev ? (
                <button
                  type="button"
                  onClick={() => goToChapter(adjacent.prev!.id)}
                  className="btn-secondary min-w-0 px-3 py-2 text-[13px]"
                >
                  <ArrowLeftIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Previous</span>
                </button>
              ) : (
                <span />
              )}
              {adjacent.next ? (
                <button
                  type="button"
                  onClick={() => goToChapter(adjacent.next!.id)}
                  className="btn-secondary min-w-0 px-3 py-2 text-[13px]"
                >
                  <span className="truncate">Next chapter</span>
                  <ArrowRightIcon className="h-3.5 w-3.5 shrink-0" />
                </button>
              ) : (
                <span />
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
