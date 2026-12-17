// P5 #19 (three post-publish questions) and #23 (owner approval before a sentence reaches the homepage).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { needsReview, parseFeedback } from '../lib/feedback'
import { decisionUrl, verifyDecision } from '../lib/testimonial-links'
import { toTestimonials } from '../lib/testimonials'
import { surveySummary, type SurveyRow } from '../lib/metrics/survey'
import Testimonials from '../components/landing/Testimonials'
import { FeedbackForm } from '../components/dashboard/FeedbackCard'

const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8')
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ')
const base = { disappointed: 'very', use_case: 'clients' }

describe('parseFeedback', () => {
  it('needs the first two answers', () => {
    expect(parseFeedback({}).ok).toBe(false)
    expect(parseFeedback({ disappointed: 'very' }).ok).toBe(false)
    expect(parseFeedback({ disappointed: 'maybe', use_case: 'job' }).ok).toBe(false)
    expect(parseFeedback(base).ok).toBe(true)
  })
  it('consent without a sentence means nothing to show', () => {
    const r = parseFeedback({ ...base, consent: true, quote: '   ' })
    expect(r.ok && r.value.consent).toBe(false)
  })
  it('a public sentence needs a name to show', () => {
    expect(parseFeedback({ ...base, consent: true, quote: 'Clients now see my work first.' }).ok).toBe(false)
    const r = parseFeedback({ ...base, consent: true, quote: 'Clients now see my work first.', display_name: ' Ada  O. ' })
    expect(r.ok && r.value).toMatchObject({ consent: true, display_name: 'Ada O.' })
  })
  it('cuts every text to its limit and ignores a gift claim from the browser', () => {
    const r = parseFeedback({ ...base, quote: 'x'.repeat(400), by_when: 'y'.repeat(100), gift: false, status: 'approved' })
    if (!r.ok) throw new Error('expected ok')
    expect(r.value.quote).toHaveLength(280)
    expect(r.value.by_when).toHaveLength(40)
    expect(r.value).not.toHaveProperty('gift')
    expect(r.value).not.toHaveProperty('status')
  })
})

describe('needsReview', () => {
  const v = (o: object) => { const r = parseFeedback({ ...base, consent: true, quote: 'Q', display_name: 'Ada', ...o }); if (!r.ok) throw new Error(); return r.value }
  it('a new or changed public sentence goes back to the owner; other edits keep the decision', () => {
    expect(needsReview(null, v({}))).toBe(true)
    expect(needsReview(v({}), v({}))).toBe(false)
    expect(needsReview(v({}), v({ quote: 'Q2' }))).toBe(true)
    expect(needsReview(v({}), v({ display_role: 'Designer' }))).toBe(true)
    expect(needsReview(v({}), v({ use_case: 'job' }))).toBe(false)
  })
})

describe('approval links', () => {
  const url = decisionUrl('https://liveportfolio.site', 'secret', 'abc', 'approve')
  const q = new URL(url).searchParams
  it('verify only with the same secret, id and action', () => {
    expect(verifyDecision('secret', 'abc', 'approve', q.get('sig')!)).toBe(true)
    expect(verifyDecision('other', 'abc', 'approve', q.get('sig')!)).toBe(false)
    expect(verifyDecision('secret', 'abd', 'approve', q.get('sig')!)).toBe(false)
    expect(verifyDecision('secret', 'abc', 'reject', q.get('sig')!)).toBe(false)
    expect(verifyDecision(undefined, 'abc', 'approve', q.get('sig')!)).toBe(false)
    expect(verifyDecision('secret', 'abc', 'approve', '')).toBe(false)
  })
  it('opening a link never changes anything: only the POST button writes', () => {
    const route = src('app/api/admin/testimonial/route.ts')
    const get = route.slice(route.indexOf('export async function GET'), route.indexOf('export async function POST'))
    expect(get).not.toMatch(/\.update\(|\.insert\(|\.upsert\(|\.delete\(/)
    expect(get).toContain('method="post"')
    expect(route.slice(route.indexOf('export async function POST'))).toContain(".eq('consent', true)")
  })
})

describe('homepage testimonials', () => {
  it('only shows rows with a sentence and a name, labels gifts, and caps the list', () => {
    const rows = Array.from({ length: 9 }, (_, i) => ({ id: `${i}`, quote: 'Q', display_name: 'N', display_role: null, gift: i === 0 }))
    rows.push({ id: 'x', quote: null, display_name: 'N', display_role: null, gift: false } as never)
    const items = toTestimonials(rows as never)
    expect(items).toHaveLength(6)
    const t = text(renderToStaticMarkup(createElement(Testimonials, { items: items.slice(0, 2) })))
    expect(t).toContain('Received Pro free')
    expect(t.match(/Received Pro free/g)).toHaveLength(1)
  })
  it('the reader asks for approved AND consented rows, and the homepage refreshes hourly', () => {
    const lib = src('lib/testimonials.ts')
    expect(lib).toContain(".eq('status', 'approved').eq('consent', true)")
    expect(src('app/page.tsx')).toContain('export const revalidate = 3600')
  })
})

describe('daily report summary', () => {
  const row = (o: Partial<SurveyRow>): SurveyRow => ({ id: 'i', user_id: 'u', disappointed: 'very', use_case: 'job', by_when: null, quote: null, consent: false, display_name: null, display_role: null, gift: false, status: 'pending', ...o })
  it('counts by use case, leaves excluded accounts out, and lists consented pending sentences', () => {
    const s = surveySummary([
      row({ user_id: 'a' }), row({ user_id: 'b', disappointed: 'not', use_case: 'clients' }),
      row({ user_id: 'c', use_case: 'clients', quote: 'Q', consent: true }), row({ user_id: 'd', quote: 'private' }),
      row({ user_id: 'owner' }),
    ], new Set(['owner']))
    expect(s.answers).toBe(4)
    expect(s.veryShare).toBe(75)
    expect(s.byUse.find((u) => u.useCase === 'clients')).toMatchObject({ answers: 2, very: 1 })
    expect(s.pending.map((p) => p.user_id)).toEqual(['c'])
  })
  it('the report renders the section and signs its links', () => {
    const r = src('app/api/cron/health/route.ts')
    expect(r).toContain('surveySummary(')
    expect(r).toContain("decisionUrl(APP_URL, cronSecret, q.id, 'approve')")
    expect(r).toContain('20261218100000_feedback_responses.sql')
  })
})

describe('the dashboard card', () => {
  it('asks the three questions, worded for any use', () => {
    const t = text(renderToStaticMarkup(createElement(FeedbackForm, { onSubmit: async () => null })))
    expect(t).toContain('How would you feel if you could no longer use LivePortfolio?')
    for (const u of ['Looking for a job', 'Winning clients', 'Study, a scholarship or a visa', 'Something else']) expect(t).toContain(u)
    expect(t).toContain('By when?')
    expect(t).toContain('what would you tell someone who has no portfolio yet')
  })
  it('shows only on live portfolios and the route refuses unpublished accounts', () => {
    expect(src('app/dashboard/page.tsx')).toContain('isPublished && <FeedbackCard')
    expect(src('app/api/feedback/route.ts')).toContain("account.plan === 'unpublished'")
  })
  it('the migration turns RLS on and revokes browser grants', () => {
    const sql = src('supabase/manual/20261218100000_feedback_responses.sql')
    expect(sql).toContain('enable row level security')
    expect(sql).toContain('revoke all on table public.feedback_responses from anon, authenticated')
  })
})
