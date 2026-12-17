// The positioning lives in one file (lib/copy/positioning.ts). These tests keep it short enough for search results and make sure
// the surfaces that state it read it from there instead of typing their own version.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as P from '../lib/copy/positioning'
import { shareLinks } from '../lib/share'

describe('positioning source of truth', () => {
  it('fits search results and social previews', () => {
    expect(P.META_DESCRIPTION.length).toBeLessThanOrEqual(155)
    expect(P.META_TITLE.length).toBeLessThanOrEqual(60)
  })
  it('says the differentiator: created for you from what you already have', () => {
    expect(P.VALUE).toMatch(/created for you from your CV or a few answers/)
    expect(P.META_DESCRIPTION).toMatch(/your CV or a few answers/)
    expect(P.LONG_DESCRIPTION).toMatch(/without having to explain everything from scratch/)
  })
  it('job hunting is one use among four, not the identity', () => {
    expect(P.USE_CASES).toHaveLength(4)
    expect(P.USE_CASES.map((u) => u.id)).toEqual(['job', 'clients', 'role', 'create'])
    for (const phrase of P.BANNED_PHRASES) {
      for (const s of [P.TAGLINE, P.VALUE, P.LONG_DESCRIPTION, P.META_DESCRIPTION, P.AUDIENCE]) expect(s.toLowerCase()).not.toContain(phrase)
    }
  })
  it('the share line echoes the headline', () => {
    expect(P.SHARE_LINE).toBe("Here's what I do, in one link:")
    expect(decodeURIComponent(shareLinks('https://x.site').find((l) => l.channel === 'whatsapp')!.href)).toContain(P.SHARE_LINE)
  })
})

describe('every surface reads the positioning', () => {
  const read = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8')
  it('root metadata, homepage and the share images use the source file', () => {
    expect(read('app/layout.tsx')).toMatch(/title: META_TITLE,[\s\S]*description: META_DESCRIPTION/)
    expect(read('app/opengraph-image.tsx')).toContain('{TAGLINE}')
    expect(read('app/twitter-image.tsx')).toContain('TAGLINE')
  })
  // 'AI portfolio builder' is allowed on the SEO landing pages (it is what people search for); the blog index is not one of them.
  it('the SEO pages promise no speed we have not measured, and only the SEO landing pages use the search terms', () => {
    expect(read('app/blog/page.tsx')).not.toMatch(/AI Portfolio Builder/i)
    for (const f of ['app/cv-to-portfolio/page.tsx', 'app/portfolio-builder/page.tsx', 'app/free-portfolio-website/page.tsx', 'app/what-is-a-portfolio/page.tsx', 'app/blog/page.tsx']) {
      const src = read(f)
      expect(src, f).not.toMatch(/in minutes|in 5 minutes|under 5 minutes|cup of tea|tech role|get hired faster/i)
      expect(src, f).toContain('{CTA}')
      expect(src, f).toMatch(/withSrc\(CREATE_HREF, '[a-z_]+'\)/)
    }
  })
  it('the blog CTA every article uses carries the value line', () => {
    expect(read('app/blog/BlogComponents.tsx')).toContain('{VALUE}')
  })
})

describe('llms.txt for AI agents', () => {
  it('says what LivePortfolio is, who it is for, real prices from plans.ts, and keeps the MCP and docs sections', async () => {
    const { llmsText } = await import('../lib/copy/llms')
    const { PLANS, comingSoon } = await import('../lib/plans')
    const txt = llmsText()
    expect(txt.startsWith('# LivePortfolio\n\n> ' + P.VALUE)).toBe(true)
    expect(txt).toContain(P.TAGLINE)
    for (const u of P.USE_CASES) expect(txt).toContain(u.title)
    expect(txt).toContain(`₦${PLANS.basic.priceNgn!.toLocaleString('en-NG')}`)
    expect(txt).toContain(`₦${PLANS.pro.priceNgn!.toLocaleString('en-NG')}`)
    for (const f of comingSoon()) expect(txt).toContain(`do not describe as available): `)
    expect(txt).toContain('## Assistant connection (MCP)')
    expect(txt).toContain('## All documentation pages')
    expect(txt.toLowerCase()).not.toMatch(/hireable|ai portfolio builder|in minutes/)
  })
})