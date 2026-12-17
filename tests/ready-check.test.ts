// P6 #24: the Publish screen shows the dashboard's own checklist score, the top two gaps with a button to the field, and the reassurance line.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ReadyCheck } from '../components/dashboard/FreePreview'
import { portfolioIntelligence } from '../lib/dashboard/intelligence'
import type { PortfolioContent } from '../components/templates/Minimal'

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/\s+/g, ' ')
const thin = { name: 'Ada', role: 'Analyst', headline: 'I make numbers readable.' } as PortfolioContent
const full = {
  name: 'Ada', role: 'Analyst', headline: 'h', avatar_url: 'a', location: 'Lagos', email: 'a@b.co', about: 'about',
  skills: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
  projects: [1, 2, 3].map((n) => ({ title: `P${n}`, problem: 'p', solution: 's', outcome: `${n}0% faster`, url: 'u', image_url: 'i', stack: [] })),
  experience: [{ company: 'A', role: 'B', period: 'C', bullets: ['one', 'two'] }], certifications: ['Cert'],
} as unknown as PortfolioContent

describe('ReadyCheck', () => {
  it('shows the same score as the dashboard and the top two gaps as buttons', () => {
    const q = portfolioIntelligence(thin)
    const fixed: string[] = []
    const html = renderToStaticMarkup(createElement(ReadyCheck, { content: thin, onFix: (id: string) => fixed.push(id) }))
    const t = text(html)
    expect(t).toContain(`Portfolio strength: ${q.score}/100`)
    expect(t).toContain('Worth doing before you publish:')
    for (const i of q.improvements.slice(0, 2)) { expect(t).toContain(i.title); expect(t).toContain(i.cta) }
    expect(t).not.toContain(q.improvements[2].title)
    expect(html.match(/<button/g)).toHaveLength(2)
    expect(t).toContain('You can publish now and keep improving it')
  })

  it('says it is in good shape when nothing is missing', () => {
    expect(portfolioIntelligence(full).improvements).toHaveLength(0)
    const t = text(renderToStaticMarkup(createElement(ReadyCheck, { content: full })))
    expect(t).toContain('Your portfolio is in good shape to publish.')
    expect(t).not.toContain('Worth doing')
  })

  it('sits above the publish button, and the dashboard wires the buttons to the editor', () => {
    const src = readFileSync(join(__dirname, '../components/dashboard/FreePreview.tsx'), 'utf8')
    expect(src.indexOf('<ReadyCheck')).toBeGreaterThan(-1)
    expect(src.indexOf('<ReadyCheck')).toBeLessThan(src.indexOf('BILLING_COPY.shortReassurance'))
    expect(readFileSync(join(__dirname, '../app/dashboard/page.tsx'), 'utf8')).toContain('onFix={goEdit}')
  })

  it('the preview page uses the dashboard checklist, not the old points table', () => {
    const src = readFileSync(join(__dirname, '../app/preview/[portfolioId]/page.tsx'), 'utf8')
    expect(src).toContain('portfolioIntelligence(content)')
    expect(src).not.toContain('calculateHealth(')
    expect(src).not.toContain('in Step 1')
  })
})
