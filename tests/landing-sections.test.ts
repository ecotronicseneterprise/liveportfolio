// Homepage copy and structure: headline, use cases with the one sourced statistic, features, and the testimonials slot.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import UseCases, { CANVA_SOURCE, USE_CASES } from '../components/landing/UseCases'
import Features from '../components/landing/Features'
import Testimonials from '../components/landing/Testimonials'
import PricingSection from '../components/PricingSection'
import { approvedTestimonials } from '../lib/testimonials'
import { t } from '../lib/onboarding/t'

const page = readFileSync(join(__dirname, '..', 'app/page.tsx'), 'utf8')

describe('hero', () => {
  it('uses headline B and says build and preview free, pay only to publish', () => {
    expect(t('landing.h1')).toBe('Everything you’ve done, in one link.')
    expect(t('landing.heroBody')).toMatch(/next job, client, promotion or application/)
    expect(t('landing.speakable')).toBe('Build and preview free. Pay only when you publish.')
    expect(page).toContain("t('landing.h1')")
    expect(page).toContain("t('landing.speakable')")
  })
})

describe('who it is for', () => {
  const html = renderToStaticMarkup(createElement(UseCases))
  it('shows five uses, and a job search is only one of them', () => {
    expect(USE_CASES).toHaveLength(5)
    for (const id of USE_CASES) expect(html).toContain(t(`landing.use.${id}.title`))
  })
  it('shows the Canva statistic once, with its source linked', () => {
    expect(html.split('72% of hiring managers').length - 1).toBe(1)
    expect(html).toContain(`href="${CANVA_SOURCE}"`)
  })
  it('comes straight after the hero', () => {
    expect(page.indexOf('<UseCases />')).toBeGreaterThan(page.indexOf('<HeroSpecimen />'))
    expect(page.indexOf('<UseCases />')).toBeLessThan(page.indexOf("t('landing.howTitle')"))
  })
  it('the page no longer speaks only to job seekers or tech professionals', () => {
    expect(page).not.toMatch(/purpose-built for (tech professionals|job seekers)|Nigerian job seekers|which is better for job seekers/i)
  })
})

describe('features', () => {
  const html = renderToStaticMarkup(createElement(Features))
  it('has the three sections and labels the Pro ones', () => {
    for (const id of ['looking', 'improve', 'chat']) expect(html).toContain(t(`landing.feat.${id}.title`))
    expect(html.split(`>${t('landing.proBadge')}<`).length - 1).toBe(2)
    expect(html).toContain('href="#assistant"')
  })
})

describe('testimonials slot', () => {
  it('renders nothing when there are no approved testimonials', async () => {
    expect(renderToStaticMarkup(createElement(Testimonials, { items: [] }))).toBe('')
    expect(await approvedTestimonials()).toEqual([])
  })
  it('renders approved ones with name and role', () => {
    const html = renderToStaticMarkup(createElement(Testimonials, { items: [{ id: '1', quote: 'It helped.', name: 'Ada', role: 'Nurse' }] }))
    expect(html).toContain('It helped.')
    expect(html).toContain('Ada')
    expect(html).toContain('Nurse')
  })
})

describe('pricing', () => {
  it('says build and preview free, and shows the short reassurance under both paid buttons', () => {
    const html = renderToStaticMarkup(createElement(PricingSection))
    expect(html).toContain('Build and preview free. Pay only when you publish')
    expect(html.split('One payment. No auto-renewal. 7-day refund.').length - 1).toBe(2)
    expect(html).not.toMatch(/For job seekers|For serious applicants/)
  })
})
