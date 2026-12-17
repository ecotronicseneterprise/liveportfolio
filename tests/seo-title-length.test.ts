import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ROLE_PAGES } from '@/lib/seo/roles'

// Google cuts titles at about 60 characters and descriptions at about 155 (SEO audit, December 2026: 29 titles and 15 descriptions
// were over). Checks the top-level metadata of every page file and the /portfolio-for/ pages. Never fix this by changing a URL.
const ROOT = process.cwd()
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
  const p = join(d, n)
  return statSync(p).isDirectory() ? walk(p) : n === 'page.tsx' ? [p] : []
})
const unq = (s: string) => s.replace(/\\(['"])/g, '$1')

describe('search result titles and descriptions fit', () => {
  it('page metadata: title at most 60, description at most 155 characters', () => {
    const over: string[] = []
    for (const f of walk(join(ROOT, 'app'))) {
      const src = readFileSync(f, 'utf8')
      const meta = src.match(/export const metadata[^=]*= \{([\s\S]*?)\n\}/)?.[1]
      if (!meta) continue
      const title = meta.match(/^ {2}title: (?:\{ absolute: )?(['"])((?:\\.|(?!\1).)*)\1/m)?.[2]
      const desc = meta.match(/^ {2}description: (['"])((?:\\.|(?!\1).)*)\1/m)?.[2]
      if (title && unq(title).length > 60) over.push(`${relative(ROOT, f)} title ${unq(title).length}`)
      if (desc && unq(desc).length > 155) over.push(`${relative(ROOT, f)} description ${unq(desc).length}`)
    }
    expect(over).toEqual([])
  })
  it('/portfolio-for/ pages', () => {
    for (const r of ROLE_PAGES) {
      expect(r.title.length, r.slug).toBeLessThanOrEqual(60)
      expect(r.description.length, r.slug).toBeLessThanOrEqual(155)
    }
  })
})
