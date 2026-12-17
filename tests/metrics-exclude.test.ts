// Demo, internal and test accounts never count in the metrics; neither do the owner's test payments.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { exclusionReason, isRealPayment } from '../lib/metrics/exclude'
import { isDisposableEmail } from '../lib/disposable-email'
import { exclusionNote, loadPopulation } from '../lib/metrics/population'

afterEach(() => vi.unstubAllEnvs())

describe('exclusionReason', () => {
  it('leaves out demo, owner, test, internal and throwaway addresses', () => {
    vi.stubEnv('PAYSTACK_TEST_EMAIL', 'Owner.Test@Example.org')
    vi.stubEnv('METRICS_EXCLUDE_EMAILS', ' friend@example.net , other@example.net')
    expect(exclusionReason('demo-ada@liveportfolio.site')).toBe('demo')
    expect(exclusionReason('NwannaChumaClifford@gmail.com')).toBe('owner_or_test')
    expect(exclusionReason('owner.test@example.org')).toBe('owner_or_test')
    expect(exclusionReason('friend@example.net')).toBe('owner_or_test')
    expect(exclusionReason('ecotronics.nterprise@gmail.com')).toBe('internal')
    expect(exclusionReason('hr@upjobs.co')).toBe('internal')
    expect(exclusionReason('x@mailinator.com')).toBe('disposable')
    expect(exclusionReason('x@sub.yopmail.com')).toBe('disposable')
    expect(exclusionReason('')).toBe('no_email')
  })
  it('counts real people', () => {
    for (const e of ['ada@gmail.com', 'tunde@company.ng', 'sam@yahoo.com']) expect(exclusionReason(e)).toBeNull()
  })
  it('does not treat a lookalike domain as disposable', () => {
    expect(isDisposableEmail('a@notmailinator.com')).toBe(false)
    expect(isDisposableEmail('a@gmail.com')).toBe(false)
    expect(isDisposableEmail('no-at-sign')).toBe(false)
  })
})

describe('isRealPayment', () => {
  const excluded = new Set(['u-demo'])
  const testRefs = new Set(['lpi_test'])
  it('drops test-tier payments and payments by excluded accounts', () => {
    expect(isRealPayment({ user_id: 'u1', ls_order_id: 'lpi_test', product_tier: 'basic' }, excluded, testRefs)).toBe(false)
    expect(isRealPayment({ user_id: 'u1', ls_order_id: 'x', product_tier: 'test' }, excluded, testRefs)).toBe(false)
    expect(isRealPayment({ user_id: 'u-demo', ls_order_id: 'y', product_tier: 'basic' }, excluded, testRefs)).toBe(false)
    expect(isRealPayment({ user_id: 'u1', ls_order_id: 'z', product_tier: 'basic' }, excluded, testRefs)).toBe(true)
  })
})

describe('loadPopulation', () => {
  function fakeDb(tables: Record<string, unknown[] | { error: true }>) {
    return {
      from(name: string) {
        const t = tables[name] ?? []
        const result = Array.isArray(t) ? { data: t, error: null } : { data: null, error: { message: 'missing' } }
        const q = { select: () => q, eq: () => q, limit: () => Promise.resolve(result) }
        return q
      },
    } as never
  }
  it('keeps only real people and their rows, and says what it left out', async () => {
    const pop = await loadPopulation(fakeDb({
      users: [
        { id: 'a', email: 'ada@gmail.com', plan: 'basic' },
        { id: 'd', email: 'demo-1@liveportfolio.site', plan: 'pro' },
        { id: 'o', email: 'nwannachumaclifford@gmail.com', plan: 'basic' },
      ],
      portfolios: [{ id: 'pa', user_id: 'a' }, { id: 'pd', user_id: 'd' }],
      payments: [
        { user_id: 'a', ls_order_id: 'r1', product_tier: 'basic', amount_cents: 1500000 },
        { user_id: 'o', ls_order_id: 'r2', product_tier: 'basic', amount_cents: 50000 },
      ],
      subscriptions: [{ user_id: 'a', plan: 'basic' }, { user_id: 'd', plan: 'pro' }],
      email_subscribers: [{ email: 'ada@gmail.com' }, { email: 'x@yopmail.com' }],
      payment_intents: { error: true }, // table not created yet: nothing breaks
    }))
    expect(pop.users.map((u) => u.id)).toEqual(['a'])
    expect(pop.portfolios.map((p) => p.id)).toEqual(['pa'])
    expect(pop.excludedPortfolioIds).toEqual(['pd'])
    expect(pop.payments.map((p) => p.ls_order_id)).toEqual(['r1'])
    expect(pop.subscriptions).toHaveLength(1)
    expect(pop.subscribers).toHaveLength(1)
    expect(exclusionNote(pop.excluded)).toBe('1 demo · 1 owner or test · 1 test or internal payments')
  })
  it('fails loudly instead of reporting zeros when a core table cannot be read', async () => {
    await expect(loadPopulation(fakeDb({ users: { error: true } }))).rejects.toThrow(/users read failed/)
  })
})

describe('throwaway domains seen in our own sign-ups', () => {
  it('blocks all ten the owner reported', () => {
    for (const d of ['necub.com', 'bankours.com', 'gotypes.com', 'gmeenramy.com', 'linuzer.com', 'jobkeeping.com', 'epaiy.com', 'nullbox.asia', '37xiao.com', 'hopefunder.com'])
      expect(isDisposableEmail(`someone@${d}`)).toBe(true)
  })
})
