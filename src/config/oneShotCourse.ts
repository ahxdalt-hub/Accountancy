/**
 * One-Shot Course structure: exactly one focused video per chapter.
 *
 * This is a separate product from the Full Chapter Course — it does NOT reuse
 * the 32 individual full-course lessons. `videoId` stays undefined until the
 * real one-shot recordings are connected (same Cloudflare Stream pattern as
 * the full course). The player shows an honest "not published" state until then.
 */

export type OneShotChapter = {
  id: string;
  number: number;
  title: string;
  /** Cloudflare Stream video UID for this one-shot video. Undefined until uploaded. */
  videoId?: string;
};

const rawOneShotChapters: Array<{ number: number; title: string }> = [
  { number: 1, title: 'Introduction to Accounting' },
  { number: 2, title: 'Theory Base of Accounting' },
  { number: 3, title: 'Recording of Transactions – I' },
  { number: 4, title: 'Recording of Transactions – II' },
  { number: 5, title: 'Bank Reconciliation Statement' },
  { number: 6, title: 'Trial Balance and Rectification of Errors' },
  { number: 7, title: 'Depreciation, Provisions and Reserves' },
  { number: 8, title: 'Financial Statements – I' },
  { number: 9, title: 'Financial Statements – II' },
];

export const oneShotChapters: OneShotChapter[] = rawOneShotChapters.map((chapter) => ({
  id: `os-ch${String(chapter.number).padStart(2, '0')}`,
  number: chapter.number,
  title: chapter.title,
}));

export const oneShotTitle = 'Plus One Accountancy — One-Shot Course';

export function findOneShotChapter(chapterId: string): OneShotChapter | null {
  return oneShotChapters.find((chapter) => chapter.id === chapterId) ?? null;
}

export function findAdjacentOneShotChapters(
  chapterId: string,
): { prev: OneShotChapter | null; next: OneShotChapter | null } {
  const index = oneShotChapters.findIndex((chapter) => chapter.id === chapterId);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: oneShotChapters[index - 1] ?? null,
    next: oneShotChapters[index + 1] ?? null,
  };
}
