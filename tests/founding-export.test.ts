import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { builtNotLive, csvCell, firstName, hasRealContent, toCsv } from '@/lib/founding/export'
import type { MUser } from '@/lib/metrics/population'

const user = (id: string, plan: string | null, email: string | null = `${id}@mail.test`): MUser =>
  ({ id, email, slug: id, plan, created_at: null, published_at: null, bootcamp_code: null })

describe('founding-members export', () => {
  it('keeps only unpublished people who have a portfolio, newest portfolio wins, most ready first', () => {
    const rows = builtNotLive(
      [user('a', 'unpublished'), user('b', 'basic'), user('c', 'unpublished'), user('d', 'unpublished'), user('e', 'unpublished', null)],
      [
        { user_id: 'a', created_at: '2026-01-01', content: { name: 'Old Name' } },
        { user_id: 'a', created_at: '2026-02-01', content: { name: 'Ada Obi', role: 'Designer', headline: 'I design', email: 'x@y.z', about: 'Hi' } },
        { user_id: 'b', created_at: '2026-01-01', content: { name: 'Paid Person' } },
        { user_id: 'd', created_at: '2026-01-01', content: null },
        { user_id: 'e', created_at: '2026-01-01', content: { name: 'No Email' } },
      ],
    )
    expect(rows.map((r) => r.slug)).toEqual(['a', 'd'])
    expect(rows[0].first_name).toBe('Ada')
    expect(rows[0].score).toBeGreaterThan(rows[1].score)
    expect(rows[1].first_name).toBe('')
    expect(rows.map((r) => r.has_content)).toEqual(['yes', 'no'])
    expect(rows[0].user_id).toBe('a')
    expect(rows[0].missing_1).not.toBe('')
    expect(rows[0].missing_2).not.toBe(rows[0].missing_1)
  })

  it('quotes CSV safely and defuses spreadsheet formulas', () => {
    expect(csvCell('plain')).toBe('plain')
    expect(csvCell('a, "b"')).toBe('"a, ""b"""')
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`)
    expect(csvCell(-5)).toBe("'-5")
    expect(toCsv([]).split('\r\n')[0]).toBe('user_id,first_name,email,slug,score,has_content,missing_1,missing_2')
    expect(firstName('  Ngozi  Eze ')).toBe('Ngozi')
  })

  it('only a name, a role and one filled section count as real content (the grant rule)', () => {
    expect(hasRealContent(null)).toBe(false)
    expect(hasRealContent({ name: 'Ada', role: 'Designer' })).toBe(false)
    expect(hasRealContent({ name: 'Ada', role: '  ', about: 'Hi' })).toBe(false)
    expect(hasRealContent({ name: 'Ada', role: 'Designer', skills: [] })).toBe(false)
    expect(hasRealContent({ name: 'Ada', role: 'Designer', skills: ['Figma'] })).toBe(true)
    expect(hasRealContent({ name: 'Ada', role: 'Designer', about: 'I design' })).toBe(true)
  })

  it('the grant SQL takes an explicit list of user ids and checks the same content rule', () => {
    const doc = readFileSync(join(process.cwd(), 'docs/founding-grant.md'), 'utf8')
    const updates = doc.split('```sql').slice(1).map((b) => b.split('```')[0]).filter((b) => /\bupdate users\b/.test(b))
    expect(updates.length).toBe(2)
    for (const sql of updates) {
      expect(sql).toMatch(/chosen\(id\) as \(values/)
      expect(sql).toMatch(/u\.id = c\.id/)
      expect(sql).not.toMatch(/lower\(u\.email\)/)
    }
    expect(updates[0]).toMatch(/content->>'name'/)
    expect(updates[0]).toMatch(/content->>'role'/)
  })

  it('the script only reads, refuses to write inside the repo and never logs rows', () => {
    const src = readFileSync(join(process.cwd(), 'scripts/export-built-not-live.ts'), 'utf8')
    expect(src).not.toMatch(/\.(update|insert|upsert|delete|rpc)\(/)
    expect(src).toContain('Refusing to write personal data inside the repository')
    const logs = src.split('\n').filter((l) => l.includes('console.'))
    for (const l of logs) expect(l).not.toMatch(/\.email|first_name|rows\[|rows\)|JSON\.stringify/)
  })
})
