// The homepage FAQ: one list for the page and the structured data, the questions people ask, and no claim the code cannot back.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FAQ, faqJsonLd } from '../components/landing/faq'
import { BILLING_COPY } from '../lib/billing/copy'
import { calculateHealthScore } from '../lib/portfolio/derive'

const all = FAQ.map((f) => `${f.q} ${f.text}`).join('\n')

describe('homepage FAQ', () => {
  it('the structured data is built from the same list as the page', () => {
    expect(faqJsonLd.mainEntity.map((m) => m.name)).toEqual(FAQ.map((f) => f.q))
    expect(faqJsonLd.mainEntity.map((m) => m.acceptedAnswer.text)).toEqual(FAQ.map((f) => f.text))
    const page = readFileSync(join(__dirname, '..', 'app/page.tsx'), 'utf8')
    expect(page).toContain('JSON.stringify(faqJsonLd)')
    expect(page).not.toContain('FAQ_ITEMS')
  })

  it('answers the questions people ask', () => {
    for (const q of [
      'Who is LivePortfolio for?',
      'I already have a job. Why would I need a portfolio?',
      'Do people actually look at portfolios?',
      'Do I need to be a developer or a designer?',
      'What happens after 12 months?',
      'Can I get a refund?',
      'Can I publish for free?',
      'What does the score measure?',
      'Who can see my portfolio and my data?',
    ]) expect(FAQ.map((f) => f.q)).toContain(q)
  })

  it('uses the billing wording from lib/billing/copy.ts for refunds', () => {
    expect(FAQ.find((f) => f.q === 'Can I get a refund?')?.text).toBe(BILLING_COPY.faqCancel)
  })

  it('makes no claim the code cannot back', () => {
    expect(all).not.toMatch(/real[- ]time|10–15 seconds|under 5 minutes|clicking any gap|purpose-built|AI-powered portfolio builder|trained|job seekers and remote workers|tech professionals/i)
    expect(all).not.toMatch(/remind|reminder/i) // reminder e-mails before a plan ends are not built
    expect(all).not.toMatch(/anonym/i) // pseudonymised at best, never anonymous
  })

  it('describes the checklist score with the points the code uses', () => {
    const full = calculateHealthScore({
      avatar_url: 'x', github_url: 'x', linkedin_url: 'x', about: 'word '.repeat(120), skills: ['a', 'b', 'c', 'd', 'e'],
      projects: [1, 2, 3].map((n) => ({ title: `P${n}`, outcome: `${n}0% faster` })), experience: [{ company: 'A', role: 'B', period: 'C' }],
    } as never)
    expect(full).toBe(100)
    const score = FAQ.find((f) => f.q === 'What does the score measure?')!.text
    const points = [...score.matchAll(/\((\d+) points? each\)|\((\d+)\)|\(5 each, up to (\d+)\)/g)].map((m) => Number(m[1] ? Number(m[1]) * 3 : m[2] ?? m[3]))
    expect(points.reduce((a, b) => a + b, 0)).toBe(100)
  })
})
