/**
 * Environment helpers. Server-only.
 *
 * Supabase mode is active only when URL, anon key and service role key are all set.
 * Without them the app uses a local file store in ./.data (development preview mode).
 */

export type SupabaseConfig = {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
};

export function getSupabaseConfig(): SupabaseConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !anonKey || !serviceRoleKey) return null;
  return { url, anonKey, serviceRoleKey };
}

export function isSupabaseMode(): boolean {
  return getSupabaseConfig() !== null;
}
