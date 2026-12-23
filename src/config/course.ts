/**
 * Single source of truth for the course structure.
 * Lesson titles are exact and must not be renamed or extended without new recordings.
 *
 * `videoId` is an optional Cloudflare Stream video UID for a lesson.
 * Videos are NOT connected yet: leave it undefined until a video is uploaded
 * and assigned. The player shows an honest "not published" state until then.
 */
export type Lesson = {
  id: string;
  title: string;
  videoId?: string;
};

export type Chapter = {
  id: string;
  number: number;
  title: string;
  lessons: Lesson[];
};

const rawChapters: Array<{ number: number; title: string; lessons: string[] }> = [
  {
    number: 1,
    title: 'Introduction to Accounting',
    lessons: [
      'Introduction',
      'Objectives of Accounting',
      'Users of Accounting',
      'Qualitative Characteristics of Accounting Information',
      'Definition of Accounting',
      'Process of Accounting',
      'Branches of Accounting',
      'Board PYQ',
    ],
  },
  {
    number: 2,
    title: 'Theory Base of Accounting',
    lessons: [
      'Theory Base of Accounting (Introduction)',
      'Basic Accounting Concept (1–4)',
      'Basic Accounting Concept (5–8)',
      'Basic Accounting Concept (9–13)',
      'Basic Accounting Concept – Combined',
      'Systems of Accounting & Basis of Accounting',
      'Accounting Standards Benefits and Limitations',
      'Board PYQ',
    ],
  },
  {
    number: 3,
    title: 'Recording of Transactions – I',
    lessons: [
      'Business Transactions and Source Documents',
      'Introduction to Double Entry Book Keeping',
      'Journal and Ledger',
      'Difference Between Journal and Ledger',
      'Accounting Entries Under GST',
      'Discount',
    ],
  },
  {
    number: 4,
    title: 'Recording of Transactions – II',
    lessons: ['Introduction', 'Journal Proper'],
  },
  {
    number: 5,
    title: 'Bank Reconciliation Statement',
    lessons: ['Introduction'],
  },
  {
    number: 6,
    title: 'Trial Balance and Rectification of Errors',
    lessons: ['Trial Balance', 'Rectification of Errors', 'Rectification Rules'],
  },
  {
    number: 7,
    title: 'Depreciation, Provisions and Reserves',
    lessons: ['Provisions', 'Reserves'],
  },
  {
    number: 8,
    title: 'Financial Statements – I',
    lessons: ['Financial Statements – I'],
  },
  {
    number: 9,
    title: 'Financial Statements – II',
    lessons: ['Financial Statements – II'],
  },
];

export const chapters: Chapter[] = rawChapters.map((chapter) => {
  const chapterId = `ch${String(chapter.number).padStart(2, '0')}`;
  return {
    id: chapterId,
    number: chapter.number,
    title: chapter.title,
    lessons: chapter.lessons.map((title, index) => ({
      id: `${chapterId}-l${String(index + 1).padStart(2, '0')}`,
      title,
    })),
  };
});

export const allLessons: Array<{ chapter: Chapter; lesson: Lesson; index: number }> = chapters.flatMap(
  (chapter) => chapter.lessons.map((lesson, index) => ({ chapter, lesson, index })),
);

export const courseStats = {
  chapterCount: chapters.length,
  lessonCount: allLessons.length,
};

export const courseTitle = 'Plus One Accountancy — Complete Course';

export function chapterNumberLabel(n: number): string {
  return String(n).padStart(2, '0');
}

export function findLesson(lessonId: string): { chapter: Chapter; lesson: Lesson; index: number } | null {
  return allLessons.find((entry) => entry.lesson.id === lessonId) ?? null;
}

export function findAdjacentLessons(lessonId: string): { prev: Lesson | null; next: Lesson | null } {
  const i = allLessons.findIndex((entry) => entry.lesson.id === lessonId);
  if (i === -1) return { prev: null, next: null };
  return {
    prev: allLessons[i - 1]?.lesson ?? null,
    next: allLessons[i + 1]?.lesson ?? null,
  };
}
