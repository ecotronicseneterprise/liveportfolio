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
  it('only the Studio fonts (the home page headline) are preloaded; every other design font loads when used, text first', () => {
    const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf8')
    for (const f of ['components/templates/Minimal.tsx', 'components/templates/Bold.tsx']) {
      expect((read(f).match(/preload: false/g) ?? []).length, f).toBe(2)
    }
    for (const f of ['components/blocks/looks/fonts-journal.ts', 'components/blocks/looks/fonts-ledger.ts']) {
      const code = read(f).split('\n').filter((l) => !l.trim().startsWith('//')).join('\n')
      expect((code.match(/preload: false/g) ?? []).length, f).toBe((code.match(/localFont\(\{/g) ?? []).length)
    }
    const studio = read('components/blocks/looks/fonts-studio.ts')
    expect(studio).toMatch(/const studioDisplay = localFont\(\{(?:(?!preload: false).)*\}\)/)
    expect(studio).toMatch(/const studioText = localFont\(\{(?:(?!preload: false).)*\}\)/)
    // every declaration swaps (text shows at once in the fallback)
    for (const f of ['components/templates/Minimal.tsx', 'components/templates/Bold.tsx', 'components/blocks/looks/fonts-journal.ts', 'components/blocks/looks/fonts-ledger.ts', 'components/blocks/looks/fonts-studio.ts']) {
      const src = read(f)
      const decls = (src.match(/(localFont|_Display|DM_Sans|Space_Mono|Sora)\(\{/g) ?? []).length
      expect((src.match(/display: 'swap'/g) ?? []).length, f).toBeGreaterThanOrEqual(decls)
    }
  })
})
