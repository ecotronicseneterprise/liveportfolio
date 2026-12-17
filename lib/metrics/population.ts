// The real population every metric is computed from: users, portfolios, payments, subscriptions and e-mail subscribers with the demo,
// internal and test accounts removed (rules in lib/metrics/exclude.ts). Both the daily report and /api/admin/metrics use this, so the
// two always agree. Server-side only (service role).
import type { SupabaseClient } from '@supabase/supabase-js'
import { exclusionReason, isExcludedEmail, isRealPayment, type ExclusionReason } from '@/lib/metrics/exclude'

export type MUser = { id: string; email: string | null; slug: string | null; plan: string | null; created_at: string | null; published_at: string | null; bootcamp_code: string | null }
export type MPortfolio = { id: string; user_id: string; health_score: number | null; template: string | null; created_at: string | null }
export type MPayment = { user_id: string | null; ls_order_id: string | null; product_tier: string | null; amount_cents: number | null; created_at: string | null; refunded_at: string | null }
export type MSubscription = { user_id: string; plan: string | null; status: string | null; expires_at: string | null; updated_at: string | null }
export type MSubscriber = { email: string | null; created_at: string | null }

export type Population = {
  users: MUser[]
  portfolios: MPortfolio[]
  payments: MPayment[]
  subscriptions: MSubscription[]
  subscribers: MSubscriber[]
  excludedUserIds: Set<string>
  excludedPortfolioIds: string[]
  excluded: Partial<Record<ExclusionReason | 'test_payment', number>>
}

const CAP = 10000 // far above today's size; the report says so if it is ever reached

export async function loadPopulation(db: SupabaseClient): Promise<Population> {
  const [u, p, pay, subs, subscribers, intents] = await Promise.all([
    db.from('users').select('id, email, slug, plan, created_at, published_at, bootcamp_code').limit(CAP),
    db.from('portfolios').select('id, user_id, health_score, template, created_at').limit(CAP),
    db.from('payments').select('user_id, ls_order_id, product_tier, amount_cents, created_at, refunded_at').limit(CAP),
    db.from('subscriptions').select('user_id, plan, status, expires_at, updated_at').limit(CAP),
    db.from('email_subscribers').select('email, created_at').eq('subscribed', true).limit(CAP),
    db.from('payment_intents').select('reference').eq('tier', 'test').limit(CAP), // missing table: no test references, nothing breaks
  ])
  for (const [name, r] of [['users', u], ['portfolios', p], ['payments', pay], ['subscriptions', subs]] as const) {
    if (r.error) throw new Error(`metrics: ${name} read failed`)
  }

  const excluded: Population['excluded'] = {}
  const excludedUserIds = new Set<string>()
  const users: MUser[] = []
  for (const row of (u.data ?? []) as MUser[]) {
    const why = exclusionReason(row.email)
    if (why) { excludedUserIds.add(row.id); excluded[why] = (excluded[why] ?? 0) + 1 } else users.push(row)
  }

  const testRefs = new Set(((intents.data ?? []) as { reference: string }[]).map((i) => i.reference))
  const payments: MPayment[] = []
  for (const row of (pay.data ?? []) as MPayment[]) {
    if (isRealPayment(row, excludedUserIds, testRefs)) payments.push(row)
    else excluded.test_payment = (excluded.test_payment ?? 0) + 1
  }

  const allPortfolios = (p.data ?? []) as MPortfolio[]
  return {
    users,
    portfolios: allPortfolios.filter((x) => !excludedUserIds.has(x.user_id)),
    payments,
    subscriptions: ((subs.data ?? []) as MSubscription[]).filter((s) => !excludedUserIds.has(s.user_id)),
    subscribers: ((subscribers.data ?? []) as MSubscriber[]).filter((s) => !isExcludedEmail(s.email)),
    excludedUserIds,
    excludedPortfolioIds: allPortfolios.filter((x) => excludedUserIds.has(x.user_id)).map((x) => x.id),
    excluded,
  }
}

/** "3 demo · 1 owner or test · 2 test payments": a one-line note for the report, so nobody wonders why totals dropped. */
export function exclusionNote(excluded: Population['excluded']): string {
  const label: Record<string, string> = { demo: 'demo', owner_or_test: 'owner or test', internal: 'internal', disposable: 'disposable e-mail', no_email: 'no e-mail', test_payment: 'test or internal payments' }
  const parts = Object.entries(excluded).filter(([, n]) => n).map(([k, n]) => `${n} ${label[k] ?? k}`)
  return parts.length ? parts.join(' · ') : 'none'
}

export const isLive = (plan: string | null | undefined) => !!plan && plan !== 'unpublished'
export const since = (iso: string | null | undefined, from: Date) => !!iso && new Date(iso).getTime() >= from.getTime()
