// Funnel events: a fixed list of names, allow-listed small props, server-side only, and never able to break a request.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const inserts: Array<{ table: string; row: Record<string, unknown> }> = []
let failInsert: 'error' | 'throw' | null = null
vi.mock('@/lib/supabase', () => ({
  getSupabaseAdmin: () => ({
    from: (table: string) => ({
      insert: async (row: Record<string, unknown>) => {
        if (failInsert === 'throw') throw new Error('boom')
        if (failInsert === 'error') return { error: { code: '42P01', message: 'relation does not exist' } }
        inserts.push({ table, row })
        return { error: null }
      },
    }),
  }),
}))
let authed: { id: string } | null = { id: 'u1' }
vi.mock('@/lib/server-auth', () => ({ getUserFromRequest: async () => authed }))

const { EVENT_NAMES, cleanProps, logEvent } = await import('../lib/events')
const { POST } = await import('../app/api/events/route')
const { NextRequest } = await import('next/server')

const root = join(__dirname, '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const req = (body: unknown) => new NextRequest('https://liveportfolio.site/api/events', { method: 'POST', body: JSON.stringify(body), headers: { authorization: 'Bearer x' } })

beforeEach(() => { inserts.length = 0; failInsert = null; authed = { id: 'u1' } })

describe('logEvent', () => {
  it('writes the name, the account and cleaned props', async () => {
    expect(await logEvent('pay_start', 'u1', { tier: 'basic', name: 'Ada Obi', cv: 'long text', email: 'a@b.c' })).toBe(true)
    expect(inserts).toEqual([{ table: 'product_events', row: { name: 'pay_start', user_id: 'u1', props: { tier: 'basic' } } }])
  })
  it('refuses unknown names', async () => {
    expect(await logEvent('anything' as never, 'u1')).toBe(false)
    expect(inserts).toHaveLength(0)
  })
  it('never throws when the table is missing or the database fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    failInsert = 'error'; expect(await logEvent('generate', 'u1')).toBe(false)
    failInsert = 'throw'; expect(await logEvent('generate', 'u1')).toBe(false)
    warn.mockRestore()
  })
  it('keeps only allow-listed keys and short values', () => {
    expect(cleanProps({ tier: 'x'.repeat(100), surface: 3, outcome: true, about: 'secret', nested: { a: 1 } })).toEqual({ tier: 'x'.repeat(40), surface: 3, outcome: true })
  })
})

describe('the database and the code agree on the event names', () => {
  it('the migration checks exactly the same list, with RLS on and browser roles revoked', () => {
    const sql = read('supabase/manual/20261217100000_product_events.sql')
    const inSql = [...sql.slice(sql.indexOf('name in ('), sql.indexOf(')),')).matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
    expect(inSql).toEqual([...EVENT_NAMES])
    expect(sql).toMatch(/enable row level security/)
    expect(sql).toMatch(/revoke all on table public\.product_events from anon, authenticated/)
    expect(read('supabase/rollbacks/20261217100000_product_events.rollback.sql')).toMatch(/drop table if exists public\.product_events/)
  })
})

describe('POST /api/events (browser-only events)', () => {
  it('records the three browser events for the signed-in account', async () => {
    for (const name of ['paywall_view', 'publish_click', 'share_click']) expect((await POST(req({ name, surface: 'preview' }))).status).toBe(204)
    expect(inserts.map((i) => i.row.name)).toEqual(['paywall_view', 'publish_click', 'share_click'])
    expect(inserts.every((i) => i.row.user_id === 'u1')).toBe(true)
  })
  it('ignores server-only names, so a browser cannot fake a payment or an account', async () => {
    for (const name of ['pay_success', 'account_created', 'generate', 'nonsense']) expect((await POST(req({ name }))).status).toBe(204)
    expect(inserts).toHaveLength(0)
  })
  it('refuses signed-out callers', async () => {
    authed = null
    expect((await POST(req({ name: 'paywall_view' }))).status).toBe(401)
  })
})

describe('events are recorded where they happen', () => {
  it.each([
    ['app/api/account/profile/route.ts', "logEvent('account_created'"],
    ['app/api/parse-cv/route.ts', "logEvent('cv_upload'"],
    ['app/api/import/route.ts', "logEvent('cv_upload'"],
    ['app/api/generate/route.ts', "logEvent('generate'"],
    ['lib/portfolio/commit.ts', "logEvent('edit'"],
    ['app/api/checkout/route.ts', "logEvent('pay_start'"],
    ['lib/billing/grant.ts', "logEvent('pay_success'"],
    ['components/UpgradeModal.tsx', "track('paywall_view'"],
    ['app/preview/[portfolioId]/page.tsx', "track('publish_click'"],
    ['components/dashboard/FreePreview.tsx', "track('publish_click'"],
    ['components/dashboard/PlanBillingPanel.tsx', "track('publish_click'"],
  ])('%s', (file, call) => expect(read(file)).toContain(call))
  it('the privacy policy says so', () => expect(read('app/privacy/page.tsx')).toContain('Product steps'))
})
