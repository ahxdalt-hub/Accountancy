import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ProductId } from '@/config/products';
import type {
  CreateOrderInput,
  EnrollmentRecord,
  OrderRecord,
  ProgressRecord,
  Store,
  UserRecord,
} from './types';

/**
 * Local preview store: a JSON file in ./.data/db.json.
 * Used only when Supabase is not configured. Not for shared production use.
 */

type ProgressRow = ProgressRecord & { userId: string };

type Db = {
  users: UserRecord[];
  orders: OrderRecord[];
  enrollments: EnrollmentRecord[];
  progress: ProgressRow[];
};

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const EMPTY: Db = { users: [], orders: [], enrollments: [], progress: [] };

// Serialize writes inside this process so read-modify-write cannot interleave.
let queue: Promise<unknown> = Promise.resolve();

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => undefined);
  return next;
}

async function readDb(): Promise<Db> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<Db>;
    return {
      users: parsed.users ?? [],
      orders: parsed.orders ?? [],
      enrollments: parsed.enrollments ?? [],
      progress: parsed.progress ?? [],
    };
  } catch {
    return structuredClone(EMPTY);
  }
}

async function writeDb(db: Db): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmp, DB_FILE);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export const localStore: Store = {
  async findUserByEmail(email) {
    const db = await readDb();
    const target = normalizeEmail(email);
    return db.users.find((u) => u.email === target) ?? null;
  },

  async findOrCreateUser({ email, name, phone }) {
    return withLock(async () => {
      const db = await readDb();
      const target = normalizeEmail(email);
      const existing = db.users.find((u) => u.email === target);
      if (existing) return existing;
      const user: UserRecord = {
        id: randomUUID(),
        email: target,
        name: name.trim(),
        phone: phone?.trim() || null,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      await writeDb(db);
      return user;
    });
  },

  async getUserById(id) {
    const db = await readDb();
    return db.users.find((u) => u.id === id) ?? null;
  },

  async createOrder(input: CreateOrderInput) {
    return withLock(async () => {
      const db = await readDb();
      const order: OrderRecord = {
        id: randomUUID(),
        userId: input.userId,
        email: normalizeEmail(input.email),
        name: input.name.trim(),
        phone: input.phone?.trim() || null,
        productId: input.productId,
        amountPaise: input.amountPaise,
        currency: input.currency,
        provider: input.provider,
        providerOrderId: input.providerOrderId,
        providerPaymentId: null,
        status: 'created',
        createdAt: new Date().toISOString(),
        paidAt: null,
      };
      db.orders.push(order);
      await writeDb(db);
      return order;
    });
  },

  async getOrder(id) {
    const db = await readDb();
    return db.orders.find((o) => o.id === id) ?? null;
  },

  async attachProviderOrderId(orderId, providerOrderId) {
    return withLock(async () => {
      const db = await readDb();
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return;
      order.providerOrderId = providerOrderId;
      await writeDb(db);
    });
  },

  async markOrderPaid(orderId, providerPaymentId) {
    return withLock(async () => {
      const db = await readDb();
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return null;
      if (order.status === 'paid') return { order, firstTime: false };
      order.status = 'paid';
      order.providerPaymentId = providerPaymentId;
      order.paidAt = new Date().toISOString();
      await writeDb(db);
      return { order, firstTime: true };
    });
  },

  async markOrderFailed(orderId) {
    return withLock(async () => {
      const db = await readDb();
      const order = db.orders.find((o) => o.id === orderId);
      if (!order || order.status === 'paid') return;
      order.status = 'failed';
      await writeDb(db);
    });
  },

  async getEnrollmentsByUserId(userId) {
    const db = await readDb();
    return db.enrollments.filter((e) => e.userId === userId);
  },

  async createEnrollment(userId, orderId, productId) {
    return withLock(async () => {
      const db = await readDb();
      // One enrollment per (user, product): buying one product never grants the other.
      const existing = db.enrollments.find((e) => e.userId === userId && e.productId === productId);
      if (existing) return existing;
      const enrollment: EnrollmentRecord = {
        id: randomUUID(),
        userId,
        orderId,
        productId,
        createdAt: new Date().toISOString(),
      };
      db.enrollments.push(enrollment);
      await writeDb(db);
      return enrollment;
    });
  },

  async getProgress(userId) {
    const db = await readDb();
    return db.progress
      .filter((p) => p.userId === userId)
      .map(({ lessonId, completedAt, lastViewedAt }) => ({ lessonId, completedAt, lastViewedAt }));
  },

  async upsertProgress(userId, lessonId, patch) {
    return withLock(async () => {
      const db = await readDb();
      let row = db.progress.find((p) => p.userId === userId && p.lessonId === lessonId);
      if (!row) {
        row = { userId, lessonId, completedAt: null, lastViewedAt: null };
        db.progress.push(row);
      }
      const now = new Date().toISOString();
      if (typeof patch.completed === 'boolean') row.completedAt = patch.completed ? now : null;
      if (patch.viewed) row.lastViewedAt = now;
      await writeDb(db);
      return { lessonId: row.lessonId, completedAt: row.completedAt, lastViewedAt: row.lastViewedAt };
    });
  },
};
