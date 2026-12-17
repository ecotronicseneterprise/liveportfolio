// GET  /api/feedback: the signed-in account's own answer (so the dashboard knows whether to ask).
// POST /api/feedback: save the three post-publish questions (P5 #19). Live portfolios only. One row per account; answering again
// updates it. A public sentence is only shown after the owner approves it (P5 #23); "gift" is worked out here, never taken from the browser.
// Never logs the answers.
import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/server-auth'
import { getSupabaseAdmin } from '@/lib/supabase'
import { allow } from '@/lib/connectors/limits'
import { logEvent } from '@/lib/events'
import { needsReview, parseFeedback } from '@/lib/feedback'

export const dynamic = 'force-dynamic'

const FIELDS = 'disappointed, use_case, by_when, quote, consent, display_name, display_role, status, gift'
const missingTable = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message ?? ''))

export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data, error } = await getSupabaseAdmin().from('feedback_responses').select(FIELDS).eq('user_id', user.id).maybeSingle()
  if (missingTable(error)) return NextResponse.json({ available: false, response: null })
  if (error) return NextResponse.json({ error: 'Could not load' }, { status: 500 })
  return NextResponse.json({ available: true, response: data ?? null }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!allow(`feedback:${user.id}`, 10, 60 * 60 * 1000)) return NextResponse.json({ error: 'Please try again later.' }, { status: 429 })
  let body: unknown
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }) }
  const parsed = parseFeedback(body)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })

  const db = getSupabaseAdmin()
  const { data: account } = await db.from('users').select('plan').eq('id', user.id).maybeSingle()
  if (!account || account.plan === 'unpublished') return NextResponse.json({ error: 'These questions open once your portfolio is live.' }, { status: 403 })

  const { data: prev, error: readError } = await db.from('feedback_responses').select(FIELDS).eq('user_id', user.id).maybeSingle()
  if (missingTable(readError)) return NextResponse.json({ error: 'Not available yet.' }, { status: 503 })
  if (readError) return NextResponse.json({ error: 'Could not save' }, { status: 500 })

  // A gift is an account that is live without a payment that still stands (free Pro, a cohort or an invite). Shown next to the quote.
  const { data: paid } = await db.from('payments').select('id').eq('user_id', user.id).is('refunded_at', null).limit(1)
  const gift = !(paid && paid.length)

  const v = parsed.value
  const review = needsReview(prev, v)
  const row = {
    user_id: user.id, ...v, gift, updated_at: new Date().toISOString(),
    ...(review ? { status: 'pending', decided_at: null } : prev ? {} : { status: 'pending' }),
  }
  const { error } = await db.from('feedback_responses').upsert(row, { onConflict: 'user_id' })
  if (error) return NextResponse.json({ error: 'Could not save' }, { status: 500 })
  if (!prev) await logEvent('survey_answered', user.id, { use_case: v.use_case })
  return NextResponse.json({ ok: true })
}
