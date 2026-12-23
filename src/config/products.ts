/**
 * Product catalog. Two separate digital products with independent entitlements.
 *
 * Product IDs are stable identifiers used for orders, enrollments and access
 * checks. Never rename them without a data migration.
 */

export type ProductId = 'full_course' | 'one_shot_course';

export type Product = {
  id: ProductId;
  /** Customer-facing name. */
  name: string;
  /** Short one-line description. */
  description: string;
  /** Selling price in INR. */
  priceInr: number;
  /** Crossed-out reference price in INR, or null. */
  comparePriceInr: number | null;
  /** Server-side amount source of truth. */
  amountPaise: number;
  /** Feature list shown on cards and product pages. */
  features: string[];
};

const FULL_PRICE_INR = 49;
const FULL_COMPARE_INR = 128;
const ONESHOT_PRICE_INR = 29;
const ONESHOT_COMPARE_INR = 96;

/** All products, keyed by id. Server code resolves the amount from here. */
export const products: Record<ProductId, Product> = {
  full_course: {
    id: 'full_course',
    name: 'Plus One Accountancy — Full Course',
    description: 'Complete video classes covering all nine chapters, explained lesson by lesson.',
    priceInr: FULL_PRICE_INR,
    comparePriceInr: FULL_COMPARE_INR,
    amountPaise: FULL_PRICE_INR * 100,
    features: [
      '9 chapters',
      '32 lessons, chapter-wise',
      'Complete chapter-wise learning',
      'One-time payment',
      'Access after successful purchase',
    ],
  },
  one_shot_course: {
    id: 'one_shot_course',
    name: 'Plus One Accountancy — One-Shot Course',
    description: 'Revise your entire syllabus with one focused video lesson for each chapter.',
    priceInr: ONESHOT_PRICE_INR,
    comparePriceInr: ONESHOT_COMPARE_INR,
    amountPaise: ONESHOT_PRICE_INR * 100,
    features: [
      '9 chapter-wise one-shot videos',
      'One video per chapter',
      'Quick revision',
      'One-time payment',
      'Access after successful purchase',
    ],
  },
};

export const productList: Product[] = Object.values(products);

export function getProduct(id: string): Product | null {
  return (products as Record<string, Product>)[id] ?? null;
}

/** Server-side price resolution. Environment overrides stay supported. */
export function getProductAmountPaise(id: ProductId): number {
  const envKey = id === 'full_course' ? 'FULL_COURSE_PRICE_INR' : 'ONE_SHOT_COURSE_PRICE_INR';
  const raw = process.env[envKey]?.trim();
  const parsed = raw ? Number(raw) : NaN;
  if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed * 100);
  return products[id].amountPaise;
}

/** Display price, honouring the same env override the server charges. */
export function getProductPriceInr(id: ProductId): number {
  return getProductAmountPaise(id) / 100;
}

/** Compare-at price after the env override, or null. */
export function getProductComparePriceInr(id: ProductId): number | null {
  const compare = products[id].comparePriceInr;
  return compare !== null && compare > getProductPriceInr(id) ? compare : null;
}

/** Env key names for documentation. */
export const productEnvKeys: Record<ProductId, { price: string; compare: string }> = {
  full_course: { price: 'FULL_COURSE_PRICE_INR', compare: 'FULL_COURSE_COMPARE_PRICE_INR' },
  one_shot_course: { price: 'ONE_SHOT_COURSE_PRICE_INR', compare: 'ONE_SHOT_COURSE_COMPARE_PRICE_INR' },
};

/** Checkout / metadata titles per product. */
export function getCourseTitleForProduct(id: ProductId): string {
  return id === 'one_shot_course'
    ? 'Plus One Accountancy — One-Shot Course'
    : 'Plus One Accountancy — Complete Course';
}
