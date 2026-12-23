import { findLesson } from '@/config/course';
import { findOneShotChapter } from '@/config/oneShotCourse';
import { getStreamPlayback } from './cloudflare';

export type PlaybackResult =
  | { available: false }
  | { available: true; hls: string | null; mp4: string | null };

/**
 * Playback URLs for a paid full-course lesson. Call only after the caller is authorized.
 * Returns { available: false } until the lesson has a videoId and Stream is configured.
 */
export function getLessonPlayback(lessonId: string): PlaybackResult {
  const entry = findLesson(lessonId);
  if (!entry) return { available: false };
  const urls = getStreamPlayback(entry.lesson.videoId);
  return urls ? { available: true, ...urls } : { available: false };
}

/**
 * Playback URLs for a one-shot chapter video. Same rules as the full course:
 * server-signed, only after the one-shot entitlement is confirmed.
 */
export function getOneShotPlayback(chapterId: string): PlaybackResult {
  const chapter = findOneShotChapter(chapterId);
  if (!chapter) return { available: false };
  const urls = getStreamPlayback(chapter.videoId);
  return urls ? { available: true, ...urls } : { available: false };
}

/**
 * Preview playback is public, but only serves the short preview clip.
 * Configure it with PREVIEW_VIDEO_URL (direct MP4) or PREVIEW_VIDEO_ID (Stream UID).
 * Nothing is playable until a preview source is set in the environment.
 */
export function getPreviewPlayback(): PlaybackResult {
  const directUrl = process.env.PREVIEW_VIDEO_URL?.trim();
  if (directUrl && /^https:\/\//i.test(directUrl)) {
    return { available: true, hls: null, mp4: directUrl };
  }
  const previewId = process.env.PREVIEW_VIDEO_ID?.trim();
  if (previewId) {
    const urls = getStreamPlayback(previewId, 60 * 30);
    if (urls) return { available: true, ...urls };
  }
  return { available: false };
}
