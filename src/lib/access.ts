import type { ProductId } from '@/config/products';
import { getStore, type ProgressRecord } from './store';

/**
 * Server-side access checks. The only place that decides "unlocked".
 * Each product has its own entitlement: buying one never unlocks the other.
 */

export async function hasProductAccess(userId: string, productId: ProductId): Promise<boolean> {
  const enrollments = await getStore().getEnrollmentsByUserId(userId);
  return enrollments.some((e) => e.productId === productId);
}

/** Full Chapter Course entitlement. */
export async function hasCourseAccess(userId: string): Promise<boolean> {
  return hasProductAccess(userId, 'full_course');
}

/** One-Shot Course entitlement. */
export async function hasOneShotAccess(userId: string): Promise<boolean> {
  return hasProductAccess(userId, 'one_shot_course');
}

export async function getProgressMap(userId: string): Promise<Record<string, ProgressRecord>> {
  const rows = await getStore().getProgress(userId);
  const map: Record<string, ProgressRecord> = {};
  for (const row of rows) map[row.lessonId] = row;
  return map;
}
