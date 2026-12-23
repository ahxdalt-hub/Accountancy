'use client';

import { useState } from 'react';
import type { Chapter } from '@/config/course';
import { ChevronDownIcon, LockIcon, PlayIcon, CheckIcon } from '@/components/ui/Icons';

export type CourseOutlineProps = {
  chapters: Chapter[];
  /** True when the signed-in student owns the course. */
  hasAccess: boolean;
  /** Completed lesson ids for the student. */
  completedLessonIds: ReadonlySet<string>;
  onLessonClick: (chapter: Chapter, lessonId: string) => void;
};

/**
 * Compact chapter accordion. Lesson names and lock states are always visible;
 * videos are playable only for enrolled students.
 */
export function CourseOutline({ chapters, hasAccess, completedLessonIds, onLessonClick }: CourseOutlineProps) {
  const [openChapterIds, setOpenChapterIds] = useState<Set<string>>(
    () => new Set(chapters.slice(0, 1).map((c) => c.id)),
  );

  function toggle(chapterId: string) {
    setOpenChapterIds((prev) => {
      const next = new Set(prev);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  }

  return (
    <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-panel">
      {chapters.map((chapter) => {
        const isOpen = openChapterIds.has(chapter.id);
        const doneCount = chapter.lessons.filter((l) => completedLessonIds.has(l.id)).length;
        return (
          <div key={chapter.id}>
            <button
              type="button"
              onClick={() => toggle(chapter.id)}
              aria-expanded={isOpen}
              aria-controls={`chapter-panel-${chapter.id}`}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-muted sm:px-5"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-sm border border-line-strong bg-paper font-mono text-[11.5px] font-medium text-ink-soft">
                {String(chapter.number).padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-medium leading-snug text-ink">
                  {chapter.title}
                </span>
                <span className="mt-0.5 block text-[12px] text-muted">
                  {chapter.lessons.length} lesson{chapter.lessons.length === 1 ? '' : 's'}
                  {hasAccess && doneCount > 0 && ` · ${doneCount} done`}
                </span>
              </span>
              <ChevronDownIcon
                className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isOpen && (
              <ul id={`chapter-panel-${chapter.id}`} className="border-t border-line bg-paper/60">
                {chapter.lessons.map((lesson, lessonIndex) => {
                  const completed = completedLessonIds.has(lesson.id);
                  return (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        onClick={() => onLessonClick(chapter, lesson.id)}
                        className="group flex w-full items-center gap-3 py-2.5 pl-[4.25rem] pr-4 text-left transition-colors hover:bg-surface-muted sm:pl-[4.75rem] sm:pr-5"
                      >
                        <span className="grid h-5 w-5 shrink-0 place-items-center">
                          {hasAccess ? (
                            completed ? (
                              <span className="grid h-5 w-5 place-items-center rounded-full bg-good-soft">
                                <CheckIcon className="h-3 w-3 text-good" />
                              </span>
                            ) : (
                              <PlayIcon className="h-3.5 w-3.5 text-accent" />
                            )
                          ) : (
                            <LockIcon className="h-3.5 w-3.5 text-muted" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[13.5px] leading-snug text-ink-soft group-hover:text-ink">
                          {lesson.title}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted/80">
                          {lessonIndex + 1}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
