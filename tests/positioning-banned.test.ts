// Fails the build if copy that boxes LivePortfolio in as a job-seeker tool (or as a generic "AI portfolio builder") creeps back into
// anything the product says about itself. The phrases live in lib/copy/positioning.ts (BANNED_PHRASES).
// Allowed: blog article bodies whose topic really is jobs (kept on purpose: their search traffic is about job hunting), tests,
// and the positioning file itself, which lists the phrases.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BANNED_PHRASES, SEO_LANDING_PAGES, SEO_SEARCH_TERMS } from '../lib/copy/positioning'

const ROOT = join(__dirname, '..')
const SCAN = ['app', 'components', 'lib', 'messages', 'public', 'README.md', 'CLAUDE.md']
const ALLOW = [/^app[\\/]blog[\\/][^\\/]+[\\/]/, /^lib[\\/]copy[\\/]positioning\.ts$/]
// SEO landing pages (and their metadata, which lives in the same page file) may use the search terms people type into Google.
const isSeoPage = (rel: string) => SEO_LANDING_PAGES.some((p) => rel.replace(/\\/g, '/').startsWith(`app/${p}/`))

function files(p: string): string[] {
  const abs = join(ROOT, p)
  let st
  try { st = statSync(abs) } catch { return [] }
  if (st.isFile()) return [p]
  return readdirSync(abs).flatMap((n) => files(join(p, n)))
}

describe('banned positioning phrases', () => {
  it('appear nowhere the product describes itself', () => {
    const hits: string[] = []
    for (const f of SCAN.flatMap(files)) {
      const rel = relative(ROOT, join(ROOT, f))
      if (!/\.(tsx?|json|md|txt)$/.test(rel) || ALLOW.some((re) => re.test(rel))) continue
      // CLAUDE.md's 'Never say:' line lists the phrases on purpose
      const text = readFileSync(join(ROOT, rel), 'utf8').split(/\r?\n/).filter((l) => !l.startsWith('Never say:')).join('\n').toLowerCase()
      const seo = isSeoPage(rel)
      for (const p of BANNED_PHRASES) {
        if (seo && (SEO_SEARCH_TERMS as readonly string[]).includes(p)) continue
        if (text.includes(p)) hits.push(`${rel}: "${p}"`)
      }
    }
    expect(hits).toEqual([])
  })

  it('the SEO exemption covers only search terms on real SEO pages, never the job-seeker phrases or the homepage', () => {
    for (const p of SEO_LANDING_PAGES) expect(statSync(join(ROOT, 'app', p, 'page.tsx')).isFile()).toBe(true)
    expect(SEO_SEARCH_TERMS.every((t) => (BANNED_PHRASES as readonly string[]).includes(t))).toBe(true)
    expect(SEO_SEARCH_TERMS).not.toContain('for job seekers')
    expect(isSeoPage('app/page.tsx')).toBe(false)
    expect(isSeoPage('app/pricing/page.tsx')).toBe(false)
    // the homepage hero must not describe LivePortfolio as a builder or generator
    const home = readFileSync(join(ROOT, 'app/page.tsx'), 'utf8').toLowerCase()
    for (const t of SEO_SEARCH_TERMS) expect(home).not.toContain(t)
  })
})
