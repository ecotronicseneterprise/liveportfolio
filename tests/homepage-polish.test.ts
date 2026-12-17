import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

describe('homepage message and footer', () => {
  it('makes no social-proof claim it cannot back: the "Join other professionals" line is gone', () => {
    expect(fs.existsSync(path.resolve(__dirname, '../components/PublishedCount.tsx'))).toBe(false)
    const page = fs.readFileSync(path.resolve(__dirname, '../app/page.tsx'), 'utf8')
    expect(page).not.toMatch(/PublishedCount|Join other professionals|fastest way to look hireable|in real time/i)
  })

  it('aligns footer controls and keeps legal and cookie links on smaller screens', () => {
    const source = fs.readFileSync(path.resolve(__dirname, '../app/page.tsx'), 'utf8')
    const footer = source.slice(source.indexOf('<footer'), source.indexOf('</footer>'))
    expect(footer).toContain('flex-col items-center xl:flex-row')
    expect(footer).toContain('flex flex-wrap items-center justify-center')
    expect(footer).toContain('aria-label="Footer"')
    for (const href of ['/blog', '/terms', '/privacy', 'https://ecotronicsenterprise.com']) {
      expect(footer).toContain(`href="${href}"`)
    }
    expect(footer).toContain('<ContactLinks />')
    expect(footer).toContain('<CookieSettingsLink className="inline-flex items-center whitespace-nowrap')
  })

  it('shares the real logo: a generated 1200x630 card for Open Graph and X, set up once at the root', () => {
    const read = (p: string) => fs.readFileSync(path.resolve(__dirname, p), 'utf8')
    const og = read('../app/opengraph-image.tsx')
    expect(og).toContain("logo-512.png")
    expect(og).toContain('width: 1200, height: 630')
    expect(read('../app/twitter-image.tsx')).toContain("from './opengraph-image'")
    const layout = read('../app/layout.tsx')
    expect(layout).toContain("metadataBase: new URL('https://liveportfolio.site')")
    expect(layout).not.toContain('HOME_LOGO_SHARE_IMAGE')
    expect(read('../middleware.ts')).toContain("'twitter-image'")
  })
})
