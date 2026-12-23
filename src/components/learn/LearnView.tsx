'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Chapter } from '@/config/course';
import { findAdjacentLessons } from '@/config/course';
import { VideoPlayer } from '@/components/ui/VideoPlayer';
import { SpinnerIcon, CheckIcon, PlayIcon, ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon } from '@/components/ui/Icons';

export type LearnViewProps = {
  chapters: Chapter[];
  /** lessonId → completedAt (ISO string or null). Server-provided. */
  progress: Record<string, { completedAt: string | null }>;
  initialLessonId: string;
  courseTitle: string;
};

type Playback = { available: boolean; hls?: string | null; mp4?: string | null };

/**
 * Student dashboard: chapter navigation, video area and progress controls.
 * Playback URLs are fetched per lesson from an authorized API route —
 * the client never receives video sources it has not paid for.
 */
export function LearnView({ chapters, progress, initialLessonId, courseTitle }: LearnViewProps) {
  const router = useRouter();
  const [selectedLessonId, setSelectedLessonId] = useState(initialLessonId);
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [playbackError, setPlaybackError] = useState('');
  const [loadingPlayback, setLoadingPlayback] = useState(false);
  const [completed, setCompleted] = useState<Set<string>>(
    () => new Set(Object.entries(progress).filter(([, p]) => p.completedAt).map(([id]) => id)),
  );
  const playerAreaRef = useRef<HTMLDivElement>(null);

  const flatLessons = useMemo(
    () => chapters.flatMap((chapter) => chapter.lessons.map((lesson) => ({ chapter, lesson }))),
    [chapters],
  );

  const currentIndex = flatLessons.findIndex((entry) => entry.lesson.id === selectedLessonId);
  const current = flatLessons[currentIndex] ?? flatLessons[0];
  const adjacent = findAdjacentLessons(current.lesson.id);

  const completedCount = completed.size;
  const progressPct = Math.round((completedCount / flatLessons.length) * 100);

  // Fetch an authorized playback URL whenever the selection changes.
  useEffect(() => {
    let cancelled = false;
    setPlayback(null);
    setPlaybackError('');
    setLoadingPlayback(true);
    fetch(`/api/lessons/${encodeURIComponent(selectedLessonId)}/playback`)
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
    router.replace(`/learn?lesson=${selectedLessonId}`, { scroll: false });
    return () => {
      cancelled = true;
    };
  }, [selectedLessonId, router]);

  const toggleComplete = useCallback(
    async (lessonId: string) => {
      const nextCompleted = !completed.has(lessonId);
      setCompleted((prev) => {
        const next = new Set(prev);
        if (nextCompleted) next.add(lessonId);
        else next.delete(lessonId);
        return next;
      });
      try {
        const res = await fetch('/api/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessonId, completed: nextCompleted }),
        });
        if (!res.ok) throw new Error('failed');
        router.refresh();
      } catch {
        // Revert optimistic update so the UI never lies.
        setCompleted((prev) => {
          const next = new Set(prev);
          if (nextCompleted) next.delete(lessonId);
          else next.add(lessonId);
          return next;
        });
      }
    },
    [completed, router],
  );

  function goToLesson(lessonId: string) {
    setSelectedLessonId(lessonId);
    playerAreaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8 lg:py-8">
      {/* ── Sidebar: chapters + progress ─────────────────────────────── */}
      <aside className="lg:w-[340px] lg:shrink-0">
        <div className="rounded-lg border border-line bg-surface p-4 shadow-panel">
          <h1 className="font-display text-[15.5px] font-semibold leading-snug text-ink">{courseTitle}</h1>
          <div className="mt-3">
            <div className="flex items-center justify-between text-[12px] text-muted">
              <span>
                {completedCount} of {flatLessons.length} lessons done
              </span>
              <span className="font-medium tabular-nums text-ink-soft">{progressPct}%</span>
            </div>
            <div
              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course progress"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <nav aria-label="Course chapters" className="mt-4 space-y-4 lg:max-h-[calc(100dvh-16rem)] lg:overflow-y-auto">
          {chapters.map((chapter) => {
            const chapterDone = chapter.lessons.filter((l) => completed.has(l.id)).length;
            return (
              <div key={chapter.id}>
                <p className="flex items-baseline gap-2 px-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-muted">
                  <span className="font-mono text-[11px]">{String(chapter.number).padStart(2, '0')}</span>
                  <span className="truncate normal-case tracking-normal text-ink-soft">{chapter.title}</span>
                  {chapterDone === chapter.lessons.length && (
                    <CheckCircleIcon className="ml-auto h-3.5 w-3.5 shrink-0 text-good" />
                  )}
                </p>
                <ul className="mt-1.5 space-y-0.5">
                  {chapter.lessons.map((lesson) => {
                    const isSelected = lesson.id === selectedLessonId;
                    const isDone = completed.has(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => goToLesson(lesson.id)}
                          aria-current={isSelected ? 'true' : undefined}
                          className={`flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[13.5px] transition-colors ${
                            isSelected
                              ? 'bg-accent-soft font-medium text-accent-ink'
                              : 'text-ink-soft hover:bg-surface-muted'
                          }`}
                        >
                          <span className="grid h-[18px] w-[18px] shrink-0 place-items-center">
                            {isDone ? (
                              <span className="grid h-[18px] w-[18px] place-items-center rounded-full bg-good-soft">
                                <CheckIcon className="h-2.5 w-2.5 text-good" />
                              </span>
                            ) : (
                              <PlayIcon
                                className={`h-3 w-3 ${isSelected ? 'text-accent' : 'text-muted'}`}
                              />
                            )}
                          </span>
                          <span className="min-w-0 flex-1 truncate leading-snug">{lesson.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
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
                title={current.lesson.title}
                onEnded={() => {
                  if (!completed.has(current.lesson.id)) void toggleComplete(current.lesson.id);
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
                    This lesson is part of your course. The recording will appear here as soon as it&apos;s
                    uploaded.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-line px-4 py-3.5 sm:px-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Chapter {String(current.chapter.number).padStart(2, '0')}
                </p>
                <h2 className="mt-0.5 truncate font-display text-[17px] font-semibold text-ink">
                  {current.lesson.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void toggleComplete(current.lesson.id)}
                aria-pressed={completed.has(current.lesson.id)}
                className={`btn-quiet shrink-0 rounded px-2.5 py-1.5 text-[12.5px] ${
                  completed.has(current.lesson.id) ? 'text-good' : ''
                }`}
              >
                <CheckIcon className="h-3.5 w-3.5" />
                {completed.has(current.lesson.id) ? 'Completed' : 'Mark complete'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
              {adjacent.prev ? (
                <button
                  type="button"
                  onClick={() => goToLesson(adjacent.prev!.id)}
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
                  onClick={() => goToLesson(adjacent.next!.id)}
                  className="btn-secondary min-w-0 px-3 py-2 text-[13px]"
                >
                  <span className="truncate">Next lesson</span>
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
