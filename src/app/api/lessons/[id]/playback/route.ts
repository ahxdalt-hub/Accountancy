import { NextResponse } from 'next/server';
import { findLesson } from '@/config/course';
import { hasCourseAccess } from '@/lib/access';
import { getSessionUser } from '@/lib/auth';
import { getStore } from '@/lib/store';
import { getLessonPlayback } from '@/lib/video/playback';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Signed playback URL for a lesson. Requires a signed-in student with an enrollment. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in to continue.', code: 'UNAUTHENTICATED' }, { status: 401 });
    }
    if (!(await hasCourseAccess(user.id))) {
      return NextResponse.json({ error: 'This lesson is locked.', code: 'LOCKED' }, { status: 403 });
    }
    if (!findLesson(id)) {
      return NextResponse.json({ error: 'Lesson not found.' }, { status: 404 });
    }

    // Record that the student opened this lesson. Progress failures must not block playback.
    try {
      await getStore().upsertProgress(user.id, id, { viewed: true });
    } catch {
      /* ignore */
    }

    return NextResponse.json(getLessonPlayback(id));
  } catch (error) {
    console.error('[playback] Failed:', error);
    return NextResponse.json({ error: 'Could not load this lesson.' }, { status: 500 });
  }
}
