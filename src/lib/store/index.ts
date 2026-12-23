import { isSupabaseMode } from '../env';
import { localStore } from './local';
import { supabaseStore } from './supabase';
import type { Store } from './types';

export function getStore(): Store {
  return isSupabaseMode() ? supabaseStore : localStore;
}

export * from './types';
