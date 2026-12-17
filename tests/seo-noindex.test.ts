import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { NOINDEX_SLUGS, isNoindexSlug } from '@/lib/seo/noindex'

const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf8')

describe('pages kept out of search engines', () => {
  it('is the owner-decided list: 8 demo people and 2 internal pages, never the owner or real users', () => {
    expect(NOINDEX_SLUGS.size).toBe(10)
    for (const s of ['james-chen', 'elena-vasquez', 'supportt', 'upjobs']) expect(isNoindexSlug(s)).toBe(true)
    expect(isNoindexSlug('James-Chen')).toBe(true)
    for (const s of ['cliffordnwanna', 'chinedu-jesse-nwanna', 'obiageli-cherry-nwanna', 'obiageli-cherry-nwanna-io', 'mac-anthony', null, '']) {
      expect(isNoindexSlug(s)).toBe(false)
    }
  })
  it('the sitemap leaves them out and the portfolio page marks them noindex', () => {
    expect(read('app/sitemap.ts')).toMatch(/filter\(\(u\) => !isNoindexSlug\(u\.slug\)\)/)
    expect(read('app/portfolio/[slug]/page.tsx')).toMatch(/isNoindexSlug\(slug\) \? \{ robots: \{ index: false/)
  })
})
