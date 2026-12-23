import { redirect } from 'next/navigation';
import { allLessons, chapters, courseTitle, findLesson } from '@/config/course';
import { getSessionUser } from '@/lib/auth';
import { hasCourseAccess, getProgressMap } from '@/lib/access';
import { LearnView } from '@/components/learn/LearnView';
import { Wordmark } from '@/components/ui/Wordmark';
import { LogoutButton } from '@/components/learn/LogoutButton';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'My course', robots: { index: false, follow: false } };

export default async function LearnPage({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string; chapter?: string }>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect('/full-course?signin=1');

  if (!(await hasCourseAccess(user.id))) redirect('/');

  // Resolve the starting lesson: explicit param, else first incomplete, else first lesson.
  let initialLessonId = '';
  const requested = params.lesson && findLesson(params.lesson) ? params.lesson : '';
  if (requested) {
    initialLessonId = requested;
  } else {
    const progress = await getProgressMap(user.id);
    const firstIncomplete = allLessons.find((entry) => !progress[entry.lesson.id]?.completedAt);
    initialLessonId = (firstIncomplete ?? allLessons[0]).lesson.id;
  }

  const progressMap = await getProgressMap(user.id);
  const progress = Object.fromEntries(
    Object.entries(progressMap).map(([lessonId, record]) => [lessonId, { completedAt: record.completedAt }]),
  );

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Wordmark href="/" />
          <div className="flex items-center gap-3">
            <span className="hidden text-[13px] text-muted sm:inline">{user.name}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <LearnView
        chapters={chapters}
        progress={progress}
        initialLessonId={initialLessonId}
        courseTitle={courseTitle}
      />
    </div>
  );
}
