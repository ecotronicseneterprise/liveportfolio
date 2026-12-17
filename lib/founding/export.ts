// Founding-members outreach list: real people who built a portfolio but never published it (users.plan = 'unpublished').
// Pure functions only, so the rules are tested without a database. The script in scripts/export-built-not-live.ts feeds it
// rows read with the service role and writes the CSV to a local file. Never log what this returns: it is personal data.
import type { PortfolioContent } from '@/components/templates/Minimal'
import { portfolioIntelligence } from '@/lib/dashboard/intelligence'
import type { MUser } from '@/lib/metrics/population'

export type BuiltPortfolio = { user_id: string; content: Partial<PortfolioContent> | null; created_at: string | null }
export type BuiltNotLiveRow = { user_id: string; first_name: string; email: string; slug: string; score: number; has_content: 'yes' | 'no'; missing_1: string; missing_2: string }

export const CSV_COLUMNS: (keyof BuiltNotLiveRow)[] = ['user_id', 'first_name', 'email', 'slug', 'score', 'has_content', 'missing_1', 'missing_2']

const filled = (v: unknown) => typeof v === 'string' && v.trim() !== ''
const listed = (v: unknown) => Array.isArray(v) && v.length > 0

/**
 * The grant rule, the same one docs/founding-grant.md checks in SQL: a name, a role and at least one section with something in it
 * (about, projects, experience, education or skills). A Founding Pro grant publishes the page, so an empty portfolio never gets one.
 */
export function hasRealContent(c: Partial<PortfolioContent> | null | undefined): boolean {
  if (!c) return false
  return filled(c.name) && filled(c.role) && (filled(c.about) || listed(c.projects) || listed(c.experience) || listed(c.education) || listed(c.skills))
}

/** First word of the name on the portfolio; blank rather than a guess when there is none. */
export function firstName(name: string | null | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? ''
}

/**
 * One row per real, unpublished person with a portfolio. `users` must already have demo, owner, internal and disposable
 * accounts removed (loadPopulation does that). If a person has several portfolios, the newest one is used.
 */
export function builtNotLive(users: MUser[], portfolios: BuiltPortfolio[]): BuiltNotLiveRow[] {
  const newest = new Map<string, BuiltPortfolio>()
  for (const p of portfolios) {
    const seen = newest.get(p.user_id)
    if (!seen || (p.created_at ?? '') > (seen.created_at ?? '')) newest.set(p.user_id, p)
  }
  const rows: BuiltNotLiveRow[] = []
  for (const u of users) {
    if (u.plan !== 'unpublished' || !u.email) continue
    const p = newest.get(u.id)
    if (!p) continue
    const content = p.content ?? {}
    const q = portfolioIntelligence(content)
    rows.push({
      user_id: u.id,
      first_name: firstName(content.name),
      email: u.email,
      slug: u.slug ?? '',
      score: q.score,
      has_content: hasRealContent(p.content) ? 'yes' : 'no',
      missing_1: q.improvements[0]?.title ?? '',
      missing_2: q.improvements[1]?.title ?? '',
    })
  }
  // Closest to ready first: they are the easiest to bring over the line.
  return rows.sort((a, b) => b.score - a.score || a.email.localeCompare(b.email))
}

/** RFC 4180 quoting, plus a leading apostrophe on anything a spreadsheet would run as a formula (the file goes to Google Sheets). */
export function csvCell(value: string | number): string {
  let s = String(value)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(rows: BuiltNotLiveRow[]): string {
  const lines = [CSV_COLUMNS.join(',')]
  for (const r of rows) lines.push(CSV_COLUMNS.map((c) => csvCell(r[c])).join(','))
  return lines.join('\r\n') + '\r\n'
}
