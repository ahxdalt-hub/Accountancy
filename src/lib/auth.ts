import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { site } from '@/config/site';
import { isSupabaseMode } from './env';
import { createSupabaseServerClient } from './supabase/server';
import { getStore } from './store';

export type SessionUser = { id: string; email: string; name: string };

const COOKIE_NAME = 'poa_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 60; // 60 days

function sessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || 'local-preview-only-secret-change-me';
}

function signPayload(payload: string): string {
  return createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
}

function createSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS }),
  ).toString('base64url');
  return `${payload}.${signPayload(payload)}`;
}

function readSessionToken(token: string): string | null {
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = signPayload(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: site.url.startsWith('https://'),
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  };
}

/**
 * Current signed-in user, or null.
 * Supabase mode reads the Supabase session. Local preview mode reads the signed cookie.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (isSupabaseMode()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    try {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user?.email) return null;
      return {
        id: user.id,
        email: user.email,
        name: (user.user_metadata?.full_name as string | undefined) || user.email.split('@')[0],
      };
    } catch {
      return null;
    }
  }

  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const userId = readSessionToken(token);
  if (!userId) return null;
  const user = await getStore().getUserById(userId);
  if (!user) return null;
  return { id: user.id, email: user.email, name: user.name };
}

/** Local preview mode only. Call from a Route Handler. */
export async function setLocalSession(userId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, createSessionToken(userId), cookieOptions());
}

export async function clearLocalSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, '', { ...cookieOptions(), maxAge: 0 });
}
