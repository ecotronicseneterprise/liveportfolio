// The daily report's funnel and the "how did it go live" split.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FUNNEL_STEPS, funnel, liveSplit } from '../lib/metrics/funnel'
import { EVENT_NAMES } from '../lib/events'

const now = new Date('2026-12-17T06:00:00Z')
const ago = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString()

describe('funnel', () => {
  it('counts distinct accounts per step for 24 h and 7 days, skipping excluded and older rows', () => {
    const rows = [
      { name: 'account_created', user_id: 'a', created_at: ago(1) },
      { name: 'account_created', user_id: 'b', created_at: ago(30) },
      { name: 'generate', user_id: 'a', created_at: ago(2) },
      { name: 'generate', user_id: 'a', created_at: ago(3) }, // same person twice: counted once
      { name: 'generate', user_id: 'demo', created_at: ago(2) }, // excluded
      { name: 'paywall_view', user_id: 'b', created_at: ago(200) }, // older than 7 days
      { name: 'pay_success', user_id: null, created_at: ago(1) }, // no account
    ]
    const out = Object.fromEntries(funnel(rows, new Set(['demo']), now).map((r) => [r.name, [r.day, r.week]]))
    expect(out.account_created).toEqual([1, 2])
    expect(out.generate).toEqual([1, 1])
    expect(out.paywall_view).toEqual([0, 0])
    expect(out.pay_success).toEqual([0, 0])
  })
  it('only uses real event names', () => {
    for (const [name] of FUNNEL_STEPS) expect(EVENT_NAMES).toContain(name)
  })
})

describe('liveSplit', () => {
  const u = (id: string, plan: string, bootcamp_code: string | null = null) => ({ id, email: `${id}@x.com`, slug: id, plan, created_at: null, published_at: null, bootcamp_code })
  it('counts each live account once: paid, then cohort, then free grant', () => {
    const users = [u('paid', 'basic'), u('sub', 'pro'), u('cohort', 'basic', 'nysc'), u('gift', 'pro'), u('free', 'unpublished'), u('refunded', 'basic')]
    const payments = [
      { user_id: 'paid', ls_order_id: 'r1', product_tier: 'basic', amount_cents: 1500000, created_at: null, refunded_at: null },
      { user_id: 'refunded', ls_order_id: 'r2', product_tier: 'basic', amount_cents: 1500000, created_at: null, refunded_at: '2026-12-01' },
    ]
    const subs = [{ user_id: 'sub', plan: 'pro', status: 'active', expires_at: '2027-12-01', updated_at: null }]
    expect(liveSplit(users, payments, subs)).toEqual({ paid: 2, cohort: 1, freeGrant: 2 })
  })
})

describe('daily report wiring', () => {
  it('shows builds, the live split and the funnel, and says when the events table is missing', () => {
    const src = readFileSync(join(__dirname, '..', 'app/api/cron/health/route.ts'), 'utf8')
    for (const s of ['Portfolios built', 'Live now', 'Built but not live', 'Funnel (accounts reaching each step)', '20261217100000_product_events.sql', 'Left out of these numbers']) expect(src).toContain(s)
  })
})
