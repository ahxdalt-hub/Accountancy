import { NextResponse } from 'next/server';
import { isSupabaseMode } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Body = { name?: string; email?: string; password?: string };

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  if (!isSupabaseMode()) {
    return NextResponse.json({ error: 'Create an account at checkout.' }, { status: 400 });
  }

  const name = (body.name ?? '').trim();
  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';
  if (name.length < 2) return NextResponse.json({ error: 'Enter your full name.' }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: 'Use at least 8 characters for your password.' }, { status: 400 });
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Accounts are not configured.' }, { status: 500 });
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes('already') || message.includes('registered')) {
        return NextResponse.json({ error: 'This email already has an account. Sign in instead.' }, { status: 409 });
      }
      return NextResponse.json({ error: 'Could not create your account. Please try again.' }, { status: 400 });
    }
    if (!data.session) {
      return NextResponse.json({
        ok: true,
        needsEmailConfirmation: true,
        message: 'Check your email to confirm your account, then sign in.',
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[auth/signup] Failed:', error);
    return NextResponse.json({ error: 'Could not create your account. Please try again.' }, { status: 500 });
  }
}
