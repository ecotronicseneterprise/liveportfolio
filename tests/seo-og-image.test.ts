import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'

// A page that sets its own `openGraph` metadata replaces the inherited one, image included. Found in the December 2026 SEO
// audit: 19 live pages had no share image. Every such page must name an image, or have its own opengraph-image file.
const ROOT = process.cwd()
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
  const p = join(d, n)
  return statSync(p).isDirectory() ? walk(p) : /^(page|layout)\.tsx$/.test(n) ? [p] : []
})

describe('share images', () => {
  it('every page that sets openGraph also sets an image (or has its own opengraph-image file)', () => {
    const missing: string[] = []
    for (const f of walk(join(ROOT, 'app'))) {
      const src = readFileSync(f, 'utf8')
      if (!src.includes('openGraph:')) continue
      if (existsSync(join(dirname(f), 'opengraph-image.tsx'))) continue
      for (const m of src.matchAll(/openGraph: \{([^}]*)\}/g)) if (!m[1].includes('images')) missing.push(relative(ROOT, f))
    }
    expect(missing).toEqual([])
  })
})
