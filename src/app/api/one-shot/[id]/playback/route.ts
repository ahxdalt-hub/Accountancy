import { NextResponse } from 'next/server';
import { findOneShotChapter } from '@/config/oneShotCourse';
import { hasOneShotAccess } from '@/lib/access';
import { getSessionUser } from '@/lib/auth';
import { getStore } from '@/lib/store';
import { getOneShotPlayback } from '@/lib/video/playback';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Signed playback URL for a one-shot chapter video. Requires a signed-in
 * student with a one_shot_course enrollment — the full-course entitlement
 * does not unlock these videos.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Sign in to continue.', code: 'UNAUTHENTICATED' }, { status: 401 });
    }
    if (!(await hasOneShotAccess(user.id))) {
      return NextResponse.json({ error: 'This lesson is locked.', code: 'LOCKED' }, { status: 403 });
    }
    if (!findOneShotChapter(id)) {
      return NextResponse.json({ error: 'Lesson not found.' }, { status: 404 });
    }

    // Record that the student opened this one-shot video. Progress failures must not block playback.
    try {
      await getStore().upsertProgress(user.id, id, { viewed: true });
    } catch {
      /* ignore */
    }

    return NextResponse.json(getOneShotPlayback(id));
  } catch (error) {
    console.error('[one-shot playback] Failed:', error);
    return NextResponse.json({ error: 'Could not load this lesson.' }, { status: 500 });
  }
}
