// Writes the founding-members outreach list (real people who built a portfolio but never published) to a local CSV.
//
//   $env:NEXT_PUBLIC_SUPABASE_URL="https://<ref>.supabase.co"; $env:SUPABASE_SERVICE_ROLE_KEY="..."
//   npx vite-node --config vitest.config.ts scripts/export-built-not-live.ts -- <output.csv>
//
// READ ONLY: it only selects. The output path must be OUTSIDE the repository (the file holds names and e-mail addresses and
// must never be committed). The console gets counts only, never a name or an address. Rules: lib/founding/export.ts.
import { writeFileSync } from 'node:fs'
import { resolve, relative, isAbsolute } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { loadPopulation } from '@/lib/metrics/population'
import { builtNotLive, toCsv, type BuiltPortfolio } from '@/lib/founding/export'

async function main() {
  const out = process.argv.slice(2).filter((a) => a !== '--').pop()
  if (!out) throw new Error('Give the output file path, outside the repository.')
  const target = resolve(out)
  const rel = relative(process.cwd(), target)
  if (!rel.startsWith('..') && !isAbsolute(rel)) throw new Error('Refusing to write personal data inside the repository. Pick a path outside it.')

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
  const db = createClient(url, key, { auth: { persistSession: false } })

  const pop = await loadPopulation(db)
  const ids = pop.users.filter((u) => u.plan === 'unpublished').map((u) => u.id)
  const portfolios: BuiltPortfolio[] = []
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await db.from('portfolios').select('user_id, content, created_at').in('user_id', ids.slice(i, i + 200))
    if (error) throw new Error('portfolios read failed')
    portfolios.push(...((data ?? []) as BuiltPortfolio[]))
  }

  const rows = builtNotLive(pop.users, portfolios)
  writeFileSync(target, toCsv(rows), 'utf8')
  const band = (lo: number, hi: number) => rows.filter((r) => r.score >= lo && r.score < hi).length
  console.log(`real people: ${pop.users.length}; unpublished: ${ids.length}; with a portfolio (rows written): ${rows.length}`)
  console.log(`score bands: 0-39 ${band(0, 40)}, 40-69 ${band(40, 70)}, 70+ ${band(70, 101)}`)
  console.log(`written to ${target}`)
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : 'export failed')
  process.exit(1)
})
