import { NextResponse } from 'next/server';
import { findLesson } from '@/config/course';
import { findOneShotChapter } from '@/config/oneShotCourse';
import { hasCourseAccess, hasOneShotAccess } from '@/lib/access';
import { getSessionUser } from '@/lib/auth';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Body = { lessonId?: string; completed?: boolean };

/** Mark a lesson (full course or one-shot) complete or incomplete for the signed-in student. */
export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const lessonId = body.lessonId?.trim() ?? '';
  const isFullCourseLesson = Boolean(findLesson(lessonId));
  const isOneShotChapter = Boolean(findOneShotChapter(lessonId));
  if (!lessonId || (!isFullCourseLesson && !isOneShotChapter) || typeof body.completed !== 'boolean') {
    return NextResponse.json({ error: 'Invalid lesson.' }, { status: 400 });
  }

  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });

    // The lesson id determines which product entitlement is required.
    const hasAccess = isOneShotChapter ? await hasOneShotAccess(user.id) : await hasCourseAccess(user.id);
    if (!hasAccess) {
      return NextResponse.json({ error: 'This lesson is locked.' }, { status: 403 });
    }

    const record = await getStore().upsertProgress(user.id, lessonId, { completed: body.completed });
    return NextResponse.json({ ok: true, progress: record });
  } catch (error) {
    console.error('[progress] Failed:', error);
    return NextResponse.json({ error: 'Could not save your progress.' }, { status: 500 });
  }
}
