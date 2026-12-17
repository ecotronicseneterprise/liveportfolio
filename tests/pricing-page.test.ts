import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const src = readFileSync(join(process.cwd(), 'app/pricing/page.tsx'), 'utf8')

describe('/pricing page', () => {
  it('loads the landing stylesheet, so the .lpl wrapper gets the sans fonts and not the browser serif', () => {
    expect(src).toContain('lpl ')
    expect(src).toMatch(/import ['"]@\/components\/landing\/landing\.css['"]/)
  })
})
