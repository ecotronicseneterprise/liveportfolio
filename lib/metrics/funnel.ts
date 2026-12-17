// Pure helpers for the daily report (/api/cron/health): the funnel from product_events, and how live portfolios went live.
// Inputs are already filtered to real people (lib/metrics/population.ts); these functions only count.
import type { MPayment, MSubscription, MUser } from '@/lib/metrics/population'

export const FUNNEL_STEPS = [
  ['account_created', 'Accounts'],
  ['cv_upload', 'CV or profile imported'],
  ['generate', 'Portfolio generated'],
  ['paywall_view', 'Plan page seen'],
  ['publish_click', 'Publish clicked'],
  ['pay_start', 'Payment started'],
  ['pay_success', 'Paid'],
  ['claim_publish', 'Founding claim published'],
  ['share_click', 'Shared'],
] as const

export type EventRow = { name: string; user_id: string | null; created_at: string }
export type FunnelRow = { name: string; label: string; day: number; week: number }

/** Distinct accounts per step, in the last 24 hours and the last 7 days. Excluded accounts are skipped. */
export function funnel(rows: EventRow[], excluded: ReadonlySet<string>, now: Date): FunnelRow[] {
  const dayAgo = now.getTime() - 24 * 3600_000
  const weekAgo = now.getTime() - 7 * 24 * 3600_000
  const sets = new Map<string, { day: Set<string>; week: Set<string> }>()
  for (const r of rows) {
    if (!r.user_id || excluded.has(r.user_id)) continue
    const t = new Date(r.created_at).getTime()
    if (!(t >= weekAgo)) continue
    const s = sets.get(r.name) ?? { day: new Set<string>(), week: new Set<string>() }
    s.week.add(r.user_id)
    if (t >= dayAgo) s.day.add(r.user_id)
    sets.set(r.name, s)
  }
  return FUNNEL_STEPS.map(([name, label]) => ({ name, label, day: sets.get(name)?.day.size ?? 0, week: sets.get(name)?.week.size ?? 0 }))
}

export type LiveSplit = { paid: number; cohort: number; freeGrant: number }

/**
 * How each live portfolio went live: paid (a real payment or a paid subscription), cohort (a bootcamp link), or free grant (anything else
 * that is live without paying: invites, founding grants, legacy Pro). Each account is counted once, in that order.
 */
export function liveSplit(users: MUser[], payments: MPayment[], subscriptions: MSubscription[]): LiveSplit {
  const paid = new Set<string>()
  for (const p of payments) if (p.user_id && !p.refunded_at) paid.add(p.user_id)
  for (const s of subscriptions) if (s.status === 'active' || s.status === 'cancelled') paid.add(s.user_id)
  const out: LiveSplit = { paid: 0, cohort: 0, freeGrant: 0 }
  for (const u of users) {
    if (!u.plan || u.plan === 'unpublished') continue
    if (paid.has(u.id)) out.paid++
    else if (u.bootcamp_code) out.cohort++
    else out.freeGrant++
  }
  return out
}
