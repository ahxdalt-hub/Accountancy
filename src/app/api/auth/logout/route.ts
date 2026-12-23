import { NextResponse } from 'next/server';
import { clearLocalSession } from '@/lib/auth';
import { isSupabaseMode } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    if (isSupabaseMode()) {
      const supabase = await createSupabaseServerClient();
      await supabase?.auth.signOut();
    } else {
      await clearLocalSession();
    }
  } catch (error) {
    console.error('[auth/logout] Failed:', error);
  }
  return NextResponse.json({ ok: true });
}
