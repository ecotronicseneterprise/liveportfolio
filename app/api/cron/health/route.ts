import { timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { sendEmail } from '@/lib/email'
import { exclusionNote, isLive, loadPopulation, since } from '@/lib/metrics/population'
import { funnel, liveSplit, type EventRow } from '@/lib/metrics/funnel'
import { surveySummary, type SurveyRow } from '@/lib/metrics/survey'
import { decisionUrl } from '@/lib/testimonial-links'

export const dynamic = 'force-dynamic'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://liveportfolio.site'
const ALERT_EMAIL = 'nwannachumaclifford@gmail.com' // same address as OWNER_EMAIL in lib/metrics/exclude.ts
const GOAL = 500000
const GOAL_LABEL = '₦500,000'

function authorize(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET || ''
  if (!expected) return false
  const fromHeader = req.headers.get('x-cron-secret') || ''
  const fromBearer = (req.headers.get('authorization') || '').replace('Bearer ', '')
  const provided = fromHeader || fromBearer
  if (provided.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
}

function fmt(n: number | null | undefined): string {
  if (n == null) return '?'
  return n.toLocaleString()
}

function fmtNgn(cents: number): string {
  return '₦' + (cents / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function cell(label: string, value: string, sub?: string, color = '#111827'): string {
  return `
    <td style="padding:14px;border:1px solid #e5e7eb;border-radius:8px;vertical-align:top">
      <div style="font-size:10px;color:#6b7280;text-transform:uppercase;font-family:Arial,sans-serif;margin-bottom:6px">${label}</div>
      <div style="font-size:24px;font-weight:800;color:${color};font-family:Arial,sans-serif;line-height:1">${value}</div>
      ${sub ? `<div style="font-size:11px;color:#6b7280;font-family:Arial,sans-serif;margin-top:4px">${sub}</div>` : ''}
    </td>
  `
}

export async function GET(req: NextRequest) {
  if (!authorize(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getSupabaseAdmin()
  const now = new Date()
  const today = new Date(now); today.setHours(0, 0, 0, 0)
  const last7 = new Date(today); last7.setDate(last7.getDate() - 7)
  const last30 = new Date(today); last30.setDate(last30.getDate() - 30)
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  const last7Ago = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

  // Every number below is about real people: demo, internal and test accounts and the owner's test payments are left out
  // (lib/metrics/exclude.ts). The report says how many were left out.
  const pop = await loadPopulation(db)
  const n = (count: number) => ({ count })
  const { users, portfolios: portfolioList, payments, subscriptions: subs, subscribers } = pop
  const nowIso = now.toISOString()

  const usersTotal = n(users.length)
  const usersToday = n(users.filter((u) => since(u.created_at, today)).length)
  const usersLast7 = n(users.filter((u) => since(u.created_at, last7)).length)
  const usersLast30 = n(users.filter((u) => since(u.created_at, last30)).length)
  const published = n(users.filter((u) => isLive(u.plan)).length)
  const publishedLast7 = n(users.filter((u) => isLive(u.plan) && since(u.published_at, last7)).length)
  const subsTotal = n(subscribers.length)
  const subsToday = n(subscribers.filter((x) => since(x.created_at, today)).length)
  const subsLast7 = n(subscribers.filter((x) => since(x.created_at, last7)).length)
  const paymentsMonthList = payments.filter((p) => since(p.created_at, thisMonthStart) && !since(p.created_at, thisMonthEnd))
  const activeBasic = n(subs.filter((x) => x.plan === 'basic' && x.status === 'active' && (x.expires_at ?? '') > nowIso).length)
  const activePro = n(subs.filter((x) => x.plan === 'pro' && x.status === 'active' && (x.expires_at ?? '') > nowIso).length)
  const cancelledMonth = n(subs.filter((x) => x.status === 'cancelled' && since(x.updated_at, thisMonthStart) && !since(x.updated_at, thisMonthEnd)).length)
  const expiringIn30 = n(subs.filter((x) => x.status === 'active' && (x.expires_at ?? '') > nowIso && (x.expires_at ?? '') < in30.toISOString()).length)
  const byNewest = <T extends { created_at: string | null }>(xs: T[]) => [...xs].sort((x, y) => (y.created_at ?? '').localeCompare(x.created_at ?? ''))
  const recentSignups = { data: byNewest(users).slice(0, 5) as { email: string; slug: string; plan: string; created_at: string }[] }
  const recentPayments = { data: byNewest(payments).slice(0, 5) }
  const freeUnpub = { data: byNewest(users.filter((u) => !isLive(u.plan))).slice(0, 5) }

  const excludedPortfolios = pop.excludedPortfolioIds.length ? `(${pop.excludedPortfolioIds.join(',')})` : null
  let viewsQ = db.from('analytics_events').select('*', { count: 'exact', head: true }).eq('event_type', 'portfolio_view')
  let weekQ = db.from('analytics_events').select('portfolio_id').eq('event_type', 'portfolio_view').gte('created_at', last7Ago.toISOString()).limit(5000)
  let scoresQ = db.from('career_scores').select('id', { count: 'exact', head: true }).gte('scored_at', thisMonthStart.toISOString()).lt('scored_at', thisMonthEnd.toISOString())
  if (excludedPortfolios) {
    viewsQ = viewsQ.not('portfolio_id', 'in', excludedPortfolios)
    weekQ = weekQ.not('portfolio_id', 'in', excludedPortfolios)
    scoresQ = scoresQ.not('portfolio_id', 'in', excludedPortfolios)
  }
  const [viewsTotal, topViewedWeek, careerScores] = await Promise.all([viewsQ, weekQ, scoresQ])

  // Revenue
  const revTotal = payments.reduce((sum, p) => sum + (p.amount_cents || 0), 0)
  const revMonth = paymentsMonthList.reduce((sum, p) => sum + (p.amount_cents || 0), 0)
  const payCount = payments.length
  const payMonthCount = paymentsMonthList.length
  const excludedNote = exclusionNote(pop.excluded)

  // Builds, how live portfolios went live, and the funnel (product_events; shown as unavailable until that table exists)
  const buildsToday = portfolioList.filter((p) => since(p.created_at, today)).length
  const buildsWeek = portfolioList.filter((p) => since(p.created_at, last7)).length
  const split = liveSplit(users, payments, subs)
  const liveIds = new Set(users.filter((u) => isLive(u.plan)).map((u) => u.id))
  const builtNotLive = portfolioList.filter((p) => !liveIds.has(p.user_id)).length
  const ev = await db.from('product_events').select('name, user_id, created_at').gte('created_at', last7Ago.toISOString()).limit(20000)
  const funnelRows = ev.error ? null : funnel((ev.data ?? []) as EventRow[], pop.excludedUserIds, now)
  const funnelHtml = funnelRows
    ? funnelRows.map((r, i) => `<tr style="background:${i % 2 === 0 ? '#f9fafb' : '#ffffff'}"><td style="padding:7px 12px;font-size:12px;color:#374151">${r.label}</td><td style="padding:7px 12px;font-size:12px;color:#111827;text-align:right;font-weight:700">${fmt(r.day)}</td><td style="padding:7px 12px;font-size:12px;color:#111827;text-align:right;font-weight:700">${fmt(r.week)}</td></tr>`).join('')
    : '<tr><td colspan="3" style="padding:7px 12px;font-size:12px;color:#9ca3af">Not recorded yet: run supabase/manual/20261217100000_product_events.sql</td></tr>'

  // Post-publish questions (P5 #19) and the public sentences waiting for approval (P5 #23). The links are signed with CRON_SECRET.
  const cronSecret = process.env.CRON_SECRET || ''
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
  const fb = await db.from('feedback_responses').select('id, user_id, disappointed, use_case, by_when, quote, consent, display_name, display_role, gift, status').limit(5000)
  const survey = fb.error ? null : surveySummary((fb.data ?? []) as SurveyRow[], pop.excludedUserIds)
  const surveyHtml = !survey
    ? '<div style="font-size:12px;color:#9ca3af;margin-bottom:20px">Not collected yet: run supabase/manual/20261218100000_feedback_responses.sql</div>'
    : `<div style="font-size:12px;color:#374151;margin-bottom:8px">${fmt(survey.answers)} answers${survey.veryShare === null ? '' : ` &middot; <strong>${survey.veryShare}%</strong> would be very disappointed without it`}</div>` +
      `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;border:1px solid #e5e7eb;border-radius:8px">` +
      survey.byUse.map((u, i) => `<tr style="background:${i % 2 === 0 ? '#f9fafb' : '#ffffff'}"><td style="padding:7px 12px;font-size:12px;color:#374151">${u.label}</td><td style="padding:7px 12px;font-size:12px;color:#111827;text-align:right;font-weight:700">${fmt(u.answers)}</td><td style="padding:7px 12px;font-size:12px;color:#6b7280;text-align:right">${fmt(u.very)} very</td></tr>`).join('') +
      `</table>` +
      (survey.pending.length && cronSecret
        ? `<div style="font-size:12px;font-weight:700;color:#111827;margin-bottom:6px">Waiting for your approval (${survey.pending.length})</div>` +
          survey.pending.slice(0, 10).map((q) => `<div style="font-size:12px;color:#374151;border-left:3px solid #0A66C2;padding:4px 10px;margin-bottom:10px">&ldquo;${esc(q.quote ?? '')}&rdquo;<br><span style="color:#6b7280">${esc([q.display_name, q.display_role].filter(Boolean).join(', '))}${q.gift ? ' &middot; Received Pro free' : ''}</span><br><a href="${decisionUrl(APP_URL, cronSecret, q.id, 'approve')}" style="color:#0A66C2">Approve</a> &middot; <a href="${decisionUrl(APP_URL, cronSecret, q.id, 'reject')}" style="color:#b91c1c">Reject</a></div>`).join('')
        : '<div style="font-size:12px;color:#6b7280">No sentences waiting for approval.</div>') +
      '<div style="margin-bottom:20px"></div>'

  // Portfolio stats
  const avgHealth = portfolioList.length
    ? Math.round(portfolioList.reduce((sum, p) => sum + (p.health_score || 0), 0) / portfolioList.length)
    : 0
  const tplMinimal = portfolioList.filter(p => p.template === 'minimal').length
  const tplBold = portfolioList.filter(p => p.template === 'bold').length

  // Top portfolio this week
  const weekCounts: Record<string, number> = {}
  for (const e of topViewedWeek.data || []) {
    weekCounts[e.portfolio_id] = (weekCounts[e.portfolio_id] || 0) + 1
  }
  const topWeekId = Object.entries(weekCounts).sort((a, b) => b[1] - a[1])[0]

  // Conversion rate
  const totalUsers = usersTotal.count ?? 0
  const totalPub = published.count ?? 0
  const convRate = totalUsers > 0 ? ((totalPub / totalUsers) * 100).toFixed(1) : '0'

  // Progress bar
  const progressPct = Math.min(100, Math.round((revMonth / 100 / GOAL) * 100))
  const progressColor = progressPct >= 100 ? '#16a34a' : progressPct >= 30 ? '#0A66C2' : '#dc2626'

  const dateLabel = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const timestamp = now.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'

  // Recent signups rows
  const signupRows = (recentSignups.data || []).map((u, i) => {
    const bg = i % 2 === 0 ? '#f9fafb' : '#ffffff'
    const planColor = ['basic', 'pro'].includes(u.plan) ? '#16a34a' : '#6b7280'
    const joined = u.created_at ? new Date(u.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '?'
    return `<tr style="background:${bg}">
      <td style="padding:8px 12px;font-size:12px;color:#374151">${u.email}</td>
      <td style="padding:8px 12px;font-size:12px;color:#0A66C2">/${u.slug}</td>
      <td style="padding:8px 12px;font-size:12px;color:${planColor};font-weight:600;text-align:center">${u.plan}</td>
      <td style="padding:8px 12px;font-size:12px;color:#6b7280;text-align:right">${joined}</td>
    </tr>`
  }).join('')

  // Recent payments rows
  const paymentRows = (recentPayments.data || []).map((p, i) => {
    const bg = i % 2 === 0 ? '#f9fafb' : '#ffffff'
    const date = p.created_at ? new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '?'
    return `<tr style="background:${bg}">
      <td style="padding:8px 12px;font-size:13px;color:#16a34a;font-weight:700">${fmtNgn(p.amount_cents || 0)}</td>
      <td style="padding:8px 12px;font-size:12px;color:#374151">${p.product_tier}</td>
      <td style="padding:8px 12px;font-size:12px;color:#6b7280;text-align:right">${date}</td>
    </tr>`
  }).join('')

  // Free unpublished rows
  const freeRows = (freeUnpub.data || []).map((u, i) => {
    const bg = i % 2 === 0 ? '#fff7ed' : '#ffffff'
    const days = u.created_at ? Math.floor((Date.now() - new Date(u.created_at).getTime()) / 86400000) : '?'
    return `<tr style="background:${bg}">
      <td style="padding:7px 12px;font-size:12px;color:#374151">${u.email}</td>
      <td style="padding:7px 12px;font-size:12px;color:#9a3412;text-align:right">${days}d ago</td>
    </tr>`
  }).join('') || '<tr><td colspan="2" style="padding:7px 12px;color:#9ca3af">None</td></tr>'

  const subject = `📊 Daily Report · ${dateLabel} · ${fmtNgn(revMonth)} this month`

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f3f4f6">
<tr><td align="center" style="padding:24px 16px">
<table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%">

  <!-- Header -->
  <tr>
    <td style="background:#0A66C2;border-radius:12px 12px 0 0;padding:20px 24px">
      <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="middle">
          <div style="color:white;font-weight:700;font-size:16px">liveportfolio.site</div>
          <div style="color:#bfdbfe;font-size:12px">${dateLabel} · ${timestamp}</div>
        </td>
        <td align="right" valign="middle">
          <span style="background:#16a34a;color:white;font-weight:700;font-size:12px;padding:5px 12px;border-radius:12px">Online · Vercel</span>
        </td>
      </tr></table>
    </td>
  </tr>

  <!-- Body -->
  <tr><td style="background:white;border-radius:0 0 12px 12px;padding:24px;border:1px solid #e5e7eb;border-top:none">

    <!-- Monthly goal -->
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;background:#f0f7ff;border:1px solid #bfdbfe;border-radius:8px">
      <tr><td style="padding:14px">
        <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="font-size:13px;font-weight:700;color:#1e40af">Monthly goal — ${GOAL_LABEL}</td>
          <td align="right" style="font-size:13px;font-weight:700;color:${progressColor}">${fmtNgn(revMonth)} / ${GOAL_LABEL} (${progressPct}%)</td>
        </tr></table>
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;background:#dbeafe;border-radius:4px;height:8px">
          <tr><td width="${progressPct}%" style="background:${progressColor};height:8px;border-radius:4px;font-size:0;min-width:4px">&nbsp;</td><td></td></tr>
        </table>
        <div style="margin-top:6px;font-size:11px;color:#6b7280">${payMonthCount} payments this month · ${payCount} all time</div>
      </td></tr>
    </table>

    <!-- Metrics grid -->
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:8px">
      <tr>
        ${cell('Signups', fmt(totalUsers), `+${fmt(usersToday.count)} today · +${fmt(usersLast7.count)} week · +${fmt(usersLast30.count)} month`)}
        <td width="8"></td>
        ${cell('Revenue (NGN)', fmtNgn(revTotal), `${payCount} payments · ${fmtNgn(revMonth)} this month`, '#16a34a')}
      </tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:8px">
      <tr>
        ${cell('Published', fmt(totalPub), `${convRate}% conversion · +${fmt(publishedLast7.count)} this week`)}
        <td width="8"></td>
        ${cell('Email list', fmt(subsTotal.count), `+${fmt(subsToday.count)} today · +${fmt(subsLast7.count)} this week`)}
      </tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px">
      <tr>
        ${cell('Portfolio views', fmt(viewsTotal.count), `across ${portfolioList.length} portfolios`)}
        <td width="8"></td>
        ${cell('Avg health score', `${avgHealth}<span style="font-size:14px;color:#6b7280">/100</span>`, `Minimal: ${tplMinimal} · Bold: ${tplBold}`)}
      </tr>
    </table>

    <!-- Builds and how portfolios went live -->
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:8px">
      <tr>
        ${cell('Portfolios built', fmt(portfolioList.length), `+${fmt(buildsToday)} today · +${fmt(buildsWeek)} this week`)}
        <td width="8"></td>
        ${cell('Live now', fmt(totalPub), `${fmt(split.paid)} paid · ${fmt(split.freeGrant)} free grant · ${fmt(split.cohort)} cohort`)}
      </tr>
    </table>
    <div style="font-size:11px;color:#6b7280;margin-bottom:20px">Built but not live: <strong>${fmt(builtNotLive)}</strong></div>

    <!-- Funnel -->
    <div style="font-size:13px;font-weight:700;color:#111827;margin-bottom:8px">Funnel (accounts reaching each step)</div>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;border:1px solid #e5e7eb;border-radius:8px">
      <tr style="background:#f9fafb">
        <th style="padding:7px 12px;font-size:10px;color:#6b7280;text-align:left;font-weight:600;text-transform:uppercase">Step</th>
        <th style="padding:7px 12px;font-size:10px;color:#6b7280;text-align:right;font-weight:600;text-transform:uppercase">24 h</th>
        <th style="padding:7px 12px;font-size:10px;color:#6b7280;text-align:right;font-weight:600;text-transform:uppercase">7 days</th>
      </tr>
      ${funnelHtml}
    </table>

    <!-- Post-publish questions -->
    <div style="font-size:13px;font-weight:700;color:#111827;margin-bottom:8px">After publishing: what people use it for</div>
    ${surveyHtml}

    <!-- Subscriptions -->
    <div style="font-size:13px;font-weight:700;color:#111827;margin-bottom:8px">Subscriptions</div>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px">
      <tr><td style="padding:12px 14px">
        <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
          <td style="font-size:12px;color:#374151">
            <strong style="color:#16a34a">${fmt(activeBasic.count)}</strong> Basic active &nbsp;·&nbsp;
            <strong style="color:#16a34a">${fmt(activePro.count)}</strong> Pro active
          </td>
          <td align="right" style="font-size:12px;color:#6b7280">
            <span style="color:#dc2626">${fmt(cancelledMonth.count ?? 0)}</span> cancelled this month &nbsp;·&nbsp;
            <span style="color:#d97706">${fmt(expiringIn30.count)}</span> expiring in 30d
          </td>
        </tr></table>
      </td></tr>
    </table>

    <!-- Free unpublished -->
    <div style="font-size:13px;font-weight:700;color:#111827;margin-bottom:8px">Free users — not published yet</div>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;border:1px solid #fed7aa;border-radius:8px">
      <tr style="background:#fff7ed">
        <th style="padding:7px 12px;font-size:10px;color:#9a3412;text-align:left;font-weight:600;text-transform:uppercase">Email</th>
        <th style="padding:7px 12px;font-size:10px;color:#9a3412;text-align:right;font-weight:600;text-transform:uppercase">Signed up</th>
      </tr>
      ${freeRows}
    </table>

    <!-- Recent signups -->
    <div style="font-size:13px;font-weight:700;color:#111827;margin-bottom:8px">Recent signups</div>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;border:1px solid #e5e7eb;border-radius:8px">
      <tr style="background:#f9fafb">
        <th style="padding:8px 12px;font-size:10px;color:#6b7280;text-align:left;font-weight:600;text-transform:uppercase">Email</th>
        <th style="padding:8px 12px;font-size:10px;color:#6b7280;text-align:left;font-weight:600;text-transform:uppercase">Slug</th>
        <th style="padding:8px 12px;font-size:10px;color:#6b7280;text-align:center;font-weight:600;text-transform:uppercase">Plan</th>
        <th style="padding:8px 12px;font-size:10px;color:#6b7280;text-align:right;font-weight:600;text-transform:uppercase">Joined</th>
      </tr>
      ${signupRows || '<tr><td colspan="4" style="padding:8px 12px;color:#9ca3af">No recent signups</td></tr>'}
    </table>

    <!-- Recent payments -->
    <div style="font-size:13px;font-weight:700;color:#111827;margin-bottom:8px">Recent payments</div>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;border:1px solid #e5e7eb;border-radius:8px">
      <tr style="background:#f9fafb">
        <th style="padding:8px 12px;font-size:10px;color:#6b7280;text-align:left;font-weight:600;text-transform:uppercase">Amount (NGN)</th>
        <th style="padding:8px 12px;font-size:10px;color:#6b7280;text-align:left;font-weight:600;text-transform:uppercase">Plan</th>
        <th style="padding:8px 12px;font-size:10px;color:#6b7280;text-align:right;font-weight:600;text-transform:uppercase">Date</th>
      </tr>
      ${paymentRows || '<tr><td colspan="3" style="padding:8px 12px;color:#9ca3af">No recent payments</td></tr>'}
    </table>

    <!-- Career scores -->
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:8px">
      <tr><td style="padding:12px 14px">
        <div style="font-size:10px;color:#6b7280;text-transform:uppercase;margin-bottom:4px">Career scores this month</div>
        <div style="font-size:22px;font-weight:800;color:#111827">${fmt(careerScores.count)}</div>
      </td></tr>
    </table>

    <div style="font-size:11px;color:#6b7280;margin-bottom:12px">Left out of these numbers: ${excludedNote}</div>

    <!-- Footer -->
    <div style="padding-top:16px;border-top:1px solid #e5e7eb;font-size:11px;color:#9ca3af;text-align:center">
      Sent daily at 06:00 UTC · Hosted on Vercel ·
      <a href="${APP_URL}" style="color:#0A66C2;text-decoration:none">liveportfolio.site</a>
    </div>

  </td></tr>
</table>
</td></tr>
</table>
</body></html>`

  await sendEmail({ to: ALERT_EMAIL, subject, html })

  return NextResponse.json({ ok: true, sent_to: ALERT_EMAIL, timestamp })
}
