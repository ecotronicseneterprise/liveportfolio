// The daily report's view of the post-publish questions (P5 #19): answers by use case, the share who would be "very disappointed"
// without LivePortfolio (the Sean Ellis test), and the public sentences waiting for the owner's approval (P5 #23).
// Demo, internal and test accounts are left out, like every other metric (lib/metrics/exclude.ts).
import { USE_CASES, type UseCase } from '@/lib/feedback'

export type SurveyRow = {
  id: string; user_id: string; disappointed: string; use_case: string; by_when: string | null
  quote: string | null; consent: boolean; display_name: string | null; display_role: string | null; gift: boolean; status: string
}

export const USE_CASE_LABEL: Record<UseCase, string> = {
  job: 'Looking for a job', clients: 'Winning clients', role: 'Growing in current role', create: 'Showing what I create',
  study: 'Study, scholarship or visa', speaking: 'Speaking and networking', other: 'Something else',
}

export function surveySummary(rows: SurveyRow[], excluded: Set<string>) {
  const real = rows.filter((r) => !excluded.has(r.user_id))
  const byUse = USE_CASES.map((u) => {
    const of = real.filter((r) => r.use_case === u)
    return { useCase: u, label: USE_CASE_LABEL[u], answers: of.length, very: of.filter((r) => r.disappointed === 'very').length }
  })
  const very = real.filter((r) => r.disappointed === 'very').length
  return {
    answers: real.length,
    veryShare: real.length ? Math.round((very / real.length) * 100) : null,
    byUse,
    pending: real.filter((r) => r.consent && r.quote && r.status === 'pending'),
  }
}
