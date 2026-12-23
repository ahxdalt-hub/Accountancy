import { NextResponse } from 'next/server';
import { setLocalSession } from '@/lib/auth';
import { isSupabaseMode } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Body = { email?: string; password?: string };

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';
  if (!email) return NextResponse.json({ error: 'Enter your email address.' }, { status: 400 });

  try {
    if (isSupabaseMode()) {
      if (!password) return NextResponse.json({ error: 'Enter your password.' }, { status: 400 });
      const supabase = await createSupabaseServerClient();
      if (!supabase) return NextResponse.json({ error: 'Accounts are not configured.' }, { status: 500 });
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
      return NextResponse.json({ ok: true });
    }

    // Local preview mode: accounts are matched by email only.
    const user = await getStore().findUserByEmail(email);
    if (!user) return NextResponse.json({ error: 'No account found for this email.' }, { status: 404 });
    await setLocalSession(user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[auth/login] Failed:', error);
    return NextResponse.json({ error: 'Could not sign in. Please try again.' }, { status: 500 });
  }
}
