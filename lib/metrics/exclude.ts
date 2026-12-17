// Who counts in our numbers. Demo, internal and test accounts are left out of EVERY metric (the daily report and /api/admin/metrics),
// so signups, builds, publishes and revenue describe real people only. Server-side only.
//
// Excluded accounts:
//   - demo accounts:            demo-*@liveportfolio.site (and any @liveportfolio.site address)
//   - owner and test addresses: the daily-report address, PAYSTACK_TEST_EMAIL, and METRICS_EXCLUDE_EMAILS (comma-separated)
//   - the owner's businesses:   any address containing "ecotronics" or "upjobs"
//   - throwaway addresses:      disposable domains (lib/disposable-email.ts)
// Excluded payments: those by an excluded account, and the owner-only 'test' tier (matched through payment_intents.tier).
import { isDisposableEmail } from '@/lib/disposable-email'

/** The owner's own address: the daily report goes there, and it is never counted as a customer. */
export const OWNER_EMAIL = 'nwannachumaclifford@gmail.com'

function listedAddresses(): Set<string> {
  const extra = (process.env.METRICS_EXCLUDE_EMAILS || '').split(',')
  return new Set([OWNER_EMAIL, process.env.PAYSTACK_TEST_EMAIL || '', ...extra].map((e) => e.trim().toLowerCase()).filter(Boolean))
}

export type ExclusionReason = 'demo' | 'owner_or_test' | 'internal' | 'disposable' | 'no_email'

/** Why an address is left out of the metrics, or null when it counts. */
export function exclusionReason(email: string | null | undefined): ExclusionReason | null {
  const e = (email ?? '').trim().toLowerCase()
  if (!e) return 'no_email'
  if (e.endsWith('@liveportfolio.site')) return 'demo'
  if (listedAddresses().has(e)) return 'owner_or_test'
  if (/ecotronics|upjobs/.test(e)) return 'internal'
  if (isDisposableEmail(e)) return 'disposable'
  return null
}

export const isExcludedEmail = (email: string | null | undefined): boolean => exclusionReason(email) !== null

type Payment = { user_id: string | null; ls_order_id?: string | null; product_tier?: string | null }

/** True when a payment is real money from a real customer (not the owner's test tier, not an excluded account). */
export function isRealPayment(p: Payment, excludedUserIds: ReadonlySet<string>, testReferences: ReadonlySet<string>): boolean {
  if (p.product_tier === 'test') return false
  if (p.ls_order_id && testReferences.has(p.ls_order_id)) return false
  return !(p.user_id && excludedUserIds.has(p.user_id))
}
