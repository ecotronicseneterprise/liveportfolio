import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// A static import of a design pulls its fonts into every portfolio page's preload list. Production measured 9 preloaded font files
// (about 400 KB) on a page that used two others, and its text waited 3.7 s to paint (Lighthouse, December 2026).
const src = readFileSync(join(process.cwd(), 'app/portfolio/[slug]/page.tsx'), 'utf8')

describe('a portfolio page loads only its own design', () => {
  it('imports no design statically (types are fine)', () => {
    const staticDesign = src.split('\n').filter((l) => /^import (?!type)/.test(l) && /components\/(templates|blocks\/(Look|looks))/.test(l))
    expect(staticDesign).toEqual([])
  })
  it('loads every design, the three looks and the Pro designs on demand', () => {
    for (const d of ['Minimal', 'Bold', 'Creative', 'Developer', 'Designer', 'DataScientist', 'ProductManager', 'Finance', 'Graduate', 'Cybersecurity', 'pro/ProDesign']) {
      expect(src).toContain(`dynamic(() => import('@/components/templates/${d}'))`)
    }
    for (const l of ['Studio', 'Journal', 'Ledger']) expect(src).toContain(`dynamic(() => import('@/components/blocks/looks/${l}'))`)
  })
})
