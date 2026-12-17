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
import * as P from '../lib/copy/positioning'

const page = readFileSync(join(__dirname, '..', 'app/page.tsx'), 'utf8')

describe('hero', () => {
  it('leads with the one-link moment and the differentiator, from the positioning file', () => {
    expect(P.TAGLINE).toBe('When someone asks what you do, send them one link.')
    expect(page).toContain('<h1 className="hero-h1">{TAGLINE}</h1>')
    expect(page).toContain('{VALUE}')
    expect(page).toContain("withSrc(CREATE_HREF, 'hero')")
    expect(P.CTA_NOTE).toBe('Free to build and preview. No credit card needed. Pay only when you publish.')
  })
  it('has no long list of professions under the headline', () => {
    expect(page).not.toContain('heroAudience')
  })
})

describe('one page, many reasons to share it', () => {
  const html = renderToStaticMarkup(createElement(UseCases))
  it('shows four uses, and a job search is only one of them', () => {
    expect(USE_CASES).toHaveLength(4)
    for (const u of USE_CASES) { expect(html).toContain(u.title.replace(/'/g, '&#x27;')); expect(html).toContain(u.body.replace(/'/g, '&#x27;')) }
    expect(html).toContain(P.USE_CASES_TITLE)
  })
  it('shows the Canva statistic once, with its source linked', () => {
    expect(html.split('72% of hiring managers').length - 1).toBe(1)
    expect(html).toContain(`href="${CANVA_SOURCE}"`)
  })
  it('comes straight after the hero, then the steps, then keeping it current', () => {
    expect(page.indexOf('<UseCases />')).toBeGreaterThan(page.indexOf('<HeroSpecimen />'))
    expect(page.indexOf('<UseCases />')).toBeLessThan(page.indexOf('<Steps />'))
    expect(page.indexOf('<Steps />')).toBeLessThan(page.indexOf('<Features />'))
    expect(page.indexOf('<Features />')).toBeLessThan(page.indexOf('<Testimonials'))
  })
  it('the page no longer speaks only to job seekers or tech professionals', () => {
    expect(page).not.toMatch(/purpose-built for (tech professionals|job seekers)|Nigerian job seekers|which is better for job seekers/i)
  })
})

describe('your work changes', () => {
  const html = renderToStaticMarkup(createElement(Features))
  it('says the link stays the same, labels the Pro parts, and links to the assistant section', () => {
    expect(html).toContain(P.UPDATE_TITLE)
    expect(html).toContain(P.UPDATE_LINK.replace(/'/g, '&#x27;'))
    for (const id of ['looking', 'improve']) expect(html).toContain(t(`landing.feat.${id}.title`).replace(/'/g, '&#x27;').replace(/’/g, '’'))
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
  it('uses the new heading and plan lines, and shows the short reassurance under both paid buttons', () => {
    const html = renderToStaticMarkup(createElement(PricingSection))
    expect(html).toContain(P.PRICING_TITLE)
    expect(html).toContain(P.PRICING_LEDE.replace(/'/g, '&#x27;'))
    expect(html).toContain('For a professional portfolio you can publish and share.')
    expect(html.split('One payment. No auto-renewal. 7-day refund.').length - 1).toBe(2)
    expect(html).not.toMatch(/For job seekers|For serious applicants/)
  })
})

describe('/pricing page', () => {
  it('exists with its own metadata, reuses the section as the page heading, and is in the sitemap and the nav', () => {
    const src = readFileSync(join(__dirname, '..', 'app/pricing/page.tsx'), 'utf8')
    expect(src).toContain('<PricingSection asPage />')
    expect(src).toContain('canonical: `${SITE_URL}/pricing`')
    expect(readFileSync(join(__dirname, '..', 'app/sitemap.ts'), 'utf8')).toContain('/pricing')
    expect(readFileSync(join(__dirname, '..', 'components/LandingNav.tsx'), 'utf8')).toContain('href="/pricing"')
    expect(renderToStaticMarkup(createElement(PricingSection, { asPage: true }))).toMatch(/<h1[^>]*>Simple, honest pricing<\/h1>/)
  })
})
