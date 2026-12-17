// The homepage FAQ: one list for the page and the structured data, the questions people ask, and no claim the code cannot back.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FAQ, faqJsonLd } from '../components/landing/faq'
import { BILLING_COPY } from '../lib/billing/copy'
import { portfolioIntelligence, QUALITY_CAP } from '../lib/dashboard/intelligence'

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
      'What is LivePortfolio?',
      'Is LivePortfolio only for people looking for jobs?',
      'Do I need to know how to build a website?',
      'Do I need a CV to get started?',
      'Can I update my portfolio later?',
      'Is it free?',
      'Can I share it on LinkedIn and WhatsApp?',
      'I already have a job. Why would I need a portfolio?',
      'Do people actually look at portfolios?',
      'What happens after 12 months?',
      'Can I get a refund?',
      'What does the score measure?',
      'Who can see my portfolio and my data?',
    ]) expect(FAQ.map((f) => f.q)).toContain(q)
  })

  it('has no duplicate questions, says sharing needs publishing, and claims no speed it has not measured', () => {
    expect(new Set(FAQ.map((f) => f.q)).size).toBe(FAQ.length)
    expect(FAQ.find((f) => f.q === 'Can I share it on LinkedIn and WhatsApp?')?.text).toMatch(/^Yes, once it is published/)
    expect(all).not.toMatch(/a few minutes|in minutes|seconds/i)
  })

  it('uses the billing wording from lib/billing/copy.ts for refunds', () => {
    expect(FAQ.find((f) => f.q === 'Can I get a refund?')?.text).toBe(BILLING_COPY.faqCancel)
  })

  it('makes no claim the code cannot back', () => {
    expect(all).not.toMatch(/real[- ]time|10–15 seconds|under 5 minutes|clicking any gap|purpose-built|AI-powered portfolio builder|trained|job seekers and remote workers|tech professionals/i)
    expect(all).not.toMatch(/remind|reminder/i) // reminder e-mails before a plan ends are not built
    expect(all).not.toMatch(/anonym/i) // pseudonymised at best, never anonymous
  })

  it('describes the dashboard score the way the code computes it', () => {
    const q = portfolioIntelligence({})
    const score = FAQ.find((f) => f.q === 'What does the score measure?')!.text
    expect(score).toContain(`share of ${q.total} checks`)
    expect(score).toContain(`stops at ${QUALITY_CAP}`)
    for (const group of ['who you are', 'your projects', 'your background', 'your skills', 'next steps']) expect(score).toContain(group)
  })
})
