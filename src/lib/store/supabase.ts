import { createClient } from '@supabase/supabase-js';
import type { ProductId } from '@/config/products';
import { getSupabaseConfig } from '../env';
import type {
  CreateOrderInput,
  EnrollmentRecord,
  OrderRecord,
  ProgressRecord,
  Store,
  UserRecord,
} from './types';

/**
 * Supabase store. Uses the service role key on the server only.
 * Table definitions and row level security policies live in supabase/schema.sql.
 */

type OrderRow = {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  phone: string | null;
  product_id: string;
  amount_paise: number;
  currency: string;
  provider: string;
  provider_order_id: string | null;
  provider_payment_id: string | null;
  status: 'created' | 'paid' | 'failed';
  created_at: string;
  paid_at: string | null;
};

type EnrollmentRow = { id: string; user_id: string; order_id: string; product_id: string; created_at: string };
type ProgressRow = { user_id: string; lesson_id: string; completed_at: string | null; last_viewed_at: string | null };

function adminClient() {
  const config = getSupabaseConfig();
  if (!config) throw new Error('Supabase is not configured');
  return createClient(config.url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function toOrder(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    userId: row.user_id,
    email: row.email,
    name: row.full_name,
    phone: row.phone,
    productId: row.product_id as ProductId,
    amountPaise: row.amount_paise,
    currency: row.currency,
    provider: row.provider,
    providerOrderId: row.provider_order_id,
    providerPaymentId: row.provider_payment_id,
    status: row.status,
    createdAt: row.created_at,
    paidAt: row.paid_at,
  };
}

function toEnrollment(row: EnrollmentRow): EnrollmentRecord {
  return {
    id: row.id,
    userId: row.user_id,
    orderId: row.order_id,
    productId: row.product_id as ProductId,
    createdAt: row.created_at,
  };
}

export const supabaseStore: Store = {
  async findUserByEmail(email) {
    const db = adminClient();
    const target = email.trim().toLowerCase();
    const { data, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error) throw new Error(error.message);
    const found = data.users.find((u) => u.email?.toLowerCase() === target);
    if (!found?.email) return null;
    return {
      id: found.id,
      email: found.email,
      name: (found.user_metadata?.full_name as string | undefined) ?? found.email.split('@')[0],
      phone: (found.user_metadata?.phone as string | undefined) ?? null,
      createdAt: found.created_at,
    };
  },

  async findOrCreateUser({ email, name, phone }) {
    const db = adminClient();
    const existing = await this.findUserByEmail(email);
    if (existing) return existing;
    const { data, error } = await db.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      email_confirm: true,
      user_metadata: { full_name: name.trim(), phone: phone?.trim() || null },
    });
    if (error || !data.user?.email) throw new Error(error?.message ?? 'Could not create user');
    return this.getUserById(data.user.id) as Promise<UserRecord>;
  },

  async getUserById(id) {
    const db = adminClient();
    const { data, error } = await db.auth.admin.getUserById(id);
    if (error || !data.user?.email) return null;
    const u = data.user;
    return {
      id: u.id,
      email: u.email ?? '',
      name: (u.user_metadata?.full_name as string | undefined) ?? (u.email ?? '').split('@')[0],
      phone: (u.user_metadata?.phone as string | undefined) ?? null,
      createdAt: u.created_at,
    };
  },

  async createOrder(input: CreateOrderInput) {
    const db = adminClient();
    const { data, error } = await db
      .from('orders')
      .insert({
        user_id: input.userId,
        email: input.email.trim().toLowerCase(),
        full_name: input.name.trim(),
        phone: input.phone?.trim() || null,
        product_id: input.productId,
        amount_paise: input.amountPaise,
        currency: input.currency,
        provider: input.provider,
        provider_order_id: input.providerOrderId,
        status: 'created',
      })
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Could not create order');
    return toOrder(data as OrderRow);
  },

  async getOrder(id) {
    const db = adminClient();
    const { data, error } = await db.from('orders').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? toOrder(data as OrderRow) : null;
  },

  async attachProviderOrderId(orderId, providerOrderId) {
    const db = adminClient();
    const { error } = await db.from('orders').update({ provider_order_id: providerOrderId }).eq('id', orderId);
    if (error) throw new Error(error.message);
  },

  async markOrderPaid(orderId, providerPaymentId) {
    const db = adminClient();
    // Conditional update: only one request can move an order from unpaid to paid.
    const { data, error } = await db
      .from('orders')
      .update({ status: 'paid', provider_payment_id: providerPaymentId, paid_at: new Date().toISOString() })
      .eq('id', orderId)
      .neq('status', 'paid')
      .select('*');
    if (error) throw new Error(error.message);
    if (data && data.length > 0) {
      return { order: toOrder(data[0] as OrderRow), firstTime: true };
    }
    const order = await this.getOrder(orderId);
    if (!order) return null;
    return { order, firstTime: false };
  },

  async markOrderFailed(orderId) {
    const db = adminClient();
    const { error } = await db.from('orders').update({ status: 'failed' }).eq('id', orderId).neq('status', 'paid');
    if (error) throw new Error(error.message);
  },

  async getEnrollmentsByUserId(userId) {
    const db = adminClient();
    const { data, error } = await db.from('enrollments').select('*').eq('user_id', userId);
    if (error) throw new Error(error.message);
    return ((data ?? []) as EnrollmentRow[]).map(toEnrollment);
  },

  async createEnrollment(userId, orderId, productId) {
    const db = adminClient();
    // Unique constraint on (user_id, product_id) makes this idempotent, and
    // keeps entitlements separate: one purchase never grants the other product.
    const { data, error } = await db
      .from('enrollments')
      .upsert(
        { user_id: userId, order_id: orderId, product_id: productId },
        { onConflict: 'user_id,product_id', ignoreDuplicates: true },
      )
      .select('*');
    if (error) throw new Error(error.message);
    if (data && data.length > 0) return toEnrollment(data[0] as EnrollmentRow);
    const existing = (await this.getEnrollmentsByUserId(userId)).find((e) => e.productId === productId);
    if (!existing) throw new Error('Could not create enrollment');
    return existing;
  },

  async getProgress(userId) {
    const db = adminClient();
    const { data, error } = await db.from('lesson_progress').select('*').eq('user_id', userId);
    if (error) throw new Error(error.message);
    return ((data ?? []) as ProgressRow[]).map((row) => ({
      lessonId: row.lesson_id,
      completedAt: row.completed_at,
      lastViewedAt: row.last_viewed_at,
    }));
  },

  async upsertProgress(userId, lessonId, patch) {
    const db = adminClient();
    const { data: existingData } = await db
      .from('lesson_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('lesson_id', lessonId)
      .maybeSingle();
    const existing = existingData as ProgressRow | null;
    const now = new Date().toISOString();
    const row: ProgressRow = {
      user_id: userId,
      lesson_id: lessonId,
      completed_at:
        typeof patch.completed === 'boolean' ? (patch.completed ? now : null) : (existing?.completed_at ?? null),
      last_viewed_at: patch.viewed ? now : (existing?.last_viewed_at ?? null),
    };
    const { error } = await db.from('lesson_progress').upsert(row, { onConflict: 'user_id,lesson_id' });
    if (error) throw new Error(error.message);
    return { lessonId, completedAt: row.completed_at, lastViewedAt: row.last_viewed_at };
  },
};
