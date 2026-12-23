import type { ProductId } from '@/config/products';

export type UserRecord = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  createdAt: string;
};

export type OrderStatus = 'created' | 'paid' | 'failed';

export type OrderRecord = {
  id: string;
  userId: string;
  email: string;
  name: string;
  phone: string | null;
  productId: ProductId;
  amountPaise: number;
  currency: string;
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
};

export type EnrollmentRecord = {
  id: string;
  userId: string;
  orderId: string;
  productId: ProductId;
  createdAt: string;
};

export type ProgressRecord = {
  lessonId: string;
  completedAt: string | null;
  lastViewedAt: string | null;
};

export type CreateOrderInput = {
  userId: string;
  email: string;
  name: string;
  phone: string | null;
  productId: ProductId;
  amountPaise: number;
  currency: string;
  provider: string;
  providerOrderId: string | null;
};

export interface Store {
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findOrCreateUser(input: { email: string; name: string; phone: string | null }): Promise<UserRecord>;
  getUserById(id: string): Promise<UserRecord | null>;

  createOrder(input: CreateOrderInput): Promise<OrderRecord>;
  getOrder(id: string): Promise<OrderRecord | null>;
  attachProviderOrderId(orderId: string, providerOrderId: string): Promise<void>;
  markOrderPaid(orderId: string, providerPaymentId: string): Promise<{ order: OrderRecord; firstTime: boolean } | null>;
  markOrderFailed(orderId: string): Promise<void>;

  /** All product enrollments for a user (one row per purchased product). */
  getEnrollmentsByUserId(userId: string): Promise<EnrollmentRecord[]>;
  /** Idempotent: one enrollment per (user, product). */
  createEnrollment(userId: string, orderId: string, productId: ProductId): Promise<EnrollmentRecord>;

  getProgress(userId: string): Promise<ProgressRecord[]>;
  upsertProgress(
    userId: string,
    lessonId: string,
    patch: { completed?: boolean; viewed?: boolean },
  ): Promise<ProgressRecord>;
}
