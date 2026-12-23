import { NextResponse } from 'next/server';
import { getPreviewPlayback } from '@/lib/video/playback';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public preview clip only. Never returns full lesson videos. */
export async function GET() {
  return NextResponse.json(getPreviewPlayback());
}
