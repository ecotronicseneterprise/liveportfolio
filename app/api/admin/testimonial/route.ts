// The approve / reject links in the daily e-mail (P5 #23). The link is signed with CRON_SECRET (lib/testimonial-links.ts).
// GET only shows the sentence and a button: e-mail scanners open links, so opening one must never change anything.
// POST (the button) records the decision. Only consented sentences can be approved.
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { verifyDecision } from '@/lib/testimonial-links'

export const dynamic = 'force-dynamic'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const page = (body: string, status = 200) => new NextResponse(
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Testimonial</title></head>` +
  `<body style="font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;color:#111">${body}</body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
)

function params(req: NextRequest) {
  const u = req.nextUrl.searchParams
  return { id: u.get('id') ?? '', action: u.get('action') ?? '', sig: u.get('sig') ?? '' }
}

export async function GET(req: NextRequest) {
  const { id, action, sig } = params(req)
  if (!verifyDecision(process.env.CRON_SECRET, id, action, sig)) return page('<p>This link is not valid.</p>', 403)
  const { data } = await getSupabaseAdmin().from('feedback_responses').select('quote, consent, display_name, display_role, gift, status').eq('id', id).maybeSingle()
  if (!data) return page('<p>That answer no longer exists.</p>', 404)
  const who = [data.display_name, data.display_role].filter(Boolean).join(', ')
  return page(
    `<h1 style="font-size:20px">${action === 'approve' ? 'Show this on the homepage?' : 'Keep this off the homepage?'}</h1>` +
    `<blockquote style="font-size:18px;margin:16px 0">&ldquo;${esc(data.quote ?? '')}&rdquo;</blockquote>` +
    `<p>${esc(who)}${data.gift ? ' &middot; Received Pro free (shown on the homepage)' : ''}</p>` +
    `<p style="color:#555">Currently: ${esc(data.status)}${data.consent ? '' : ' &middot; no consent to show it'}</p>` +
    `<form method="post"><button type="submit" style="min-height:44px;padding:0 20px;border:0;border-radius:999px;background:#0A66C2;color:#fff;font-size:16px">${action === 'approve' ? 'Approve' : 'Reject'}</button></form>`,
  )
}

export async function POST(req: NextRequest) {
  const { id, action, sig } = params(req)
  if (!verifyDecision(process.env.CRON_SECRET, id, action, sig)) return page('<p>This link is not valid.</p>', 403)
  const db = getSupabaseAdmin()
  let query = db.from('feedback_responses').update({ status: action === 'approve' ? 'approved' : 'rejected', decided_at: new Date().toISOString() }).eq('id', id)
  if (action === 'approve') query = query.eq('consent', true)
  const { data, error } = await query.select('id')
  if (error) return page('<p>Could not save. Try again.</p>', 500)
  if (!data?.length) return page('<p>Nothing changed: the answer is gone, or it has no consent to be shown.</p>', 409)
  return page(`<p>${action === 'approve' ? 'Approved. It will show on the homepage within an hour.' : 'Rejected. It will not be shown.'}</p>`)
}
