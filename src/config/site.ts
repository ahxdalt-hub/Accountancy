/**
 * Site-wide configuration.
 * Change values here (or through environment variables) without touching components.
 *
 * Product pricing lives in src/config/products.ts (two products, per-product env overrides).
 */
export const site = {
  name: 'Plus One Accountancy',
  title: 'Plus One Accountancy — Chapter-wise & One-Shot Courses',
  description:
    'Learn Accountancy your way: complete chapter-wise classes or quick one-shot revision lessons for Plus One Accountancy. One-time payment, access after purchase.',
  /** Used for metadataBase and canonical URLs. Set NEXT_PUBLIC_SITE_URL in production. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  /** Optional support contact. Shown only when set. */
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '',
} as const;

export function formatInr(amountInr: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amountInr);
}
