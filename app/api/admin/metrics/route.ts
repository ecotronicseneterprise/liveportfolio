import { timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { exclusionNote, isLive, loadPopulation, since } from '@/lib/metrics/population'

export const dynamic = 'force-dynamic'

// Timing-safe secret check — set ADMIN_METRICS_SECRET in the environment
function isAuthorized(req: NextRequest): boolean {
  const token = req.headers.get('x-metrics-secret') || ''
  const secret = process.env.ADMIN_METRICS_SECRET || ''
  if (!secret) return false
  if (token.length !== secret.length) return false
  return timingSafeEqual(Buffer.from(token), Buffer.from(secret))
}

// Every number here is about real people: demo, internal and test accounts and the owner's test payments are left out
// (lib/metrics/exclude.ts), exactly as in the daily report. `excluded` says how many were left out and why.
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getSupabaseAdmin()
  const now = new Date()
  const nowIso = now.toISOString()
  const today = new Date(now); today.setHours(0, 0, 0, 0)
  const last7 = new Date(today); last7.setDate(last7.getDate() - 7)
  const last30 = new Date(today); last30.setDate(last30.getDate() - 30)
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  const last7DaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()

  const pop = await loadPopulation(db)
  const { users, portfolios, payments, subscriptions: subs, subscribers } = pop
  const live = users.filter((u) => isLive(u.plan))
  const inMonth = (iso: string | null) => since(iso, thisMonthStart) && !since(iso, thisMonthEnd)
  const paymentsThisMonth = payments.filter((p) => inMonth(p.created_at))

  const excludedPortfolios = pop.excludedPortfolioIds.length ? `(${pop.excludedPortfolioIds.join(',')})` : null
  let allViewsQ = db.from('analytics_events').select('portfolio_id').eq('event_type', 'portfolio_view').limit(50000)
  let weekViewsQ = db.from('analytics_events').select('portfolio_id').eq('event_type', 'portfolio_view').gte('created_at', last7DaysAgo.toISOString()).limit(5000)
  let totalViewsQ = db.from('analytics_events').select('*', { count: 'exact', head: true }).eq('event_type', 'portfolio_view')
  let scoresQ = db.from('career_scores').select('id', { count: 'exact', head: true }).gte('scored_at', thisMonthStart.toISOString()).lt('scored_at', thisMonthEnd.toISOString())
  if (excludedPortfolios) {
    allViewsQ = allViewsQ.not('portfolio_id', 'in', excludedPortfolios)
    weekViewsQ = weekViewsQ.not('portfolio_id', 'in', excludedPortfolios)
    totalViewsQ = totalViewsQ.not('portfolio_id', 'in', excludedPortfolios)
    scoresQ = scoresQ.not('portfolio_id', 'in', excludedPortfolios)
  }
  const [allTimeViewEvents, topViewedThisWeek, totalViewsResult, careerScoresThisMonth] = await Promise.all([allViewsQ, weekViewsQ, totalViewsQ, scoresQ])

  // Revenue in NGN: amount_cents is kobo (Paystack)
  const totalRevenueKobo = payments.reduce((s, p) => s + (p.amount_cents || 0), 0)
  const monthRevenueKobo = paymentsThisMonth.reduce((s, p) => s + (p.amount_cents || 0), 0)

  const avgHealthScore = portfolios.length ? Math.round(portfolios.reduce((s, p) => s + (p.health_score || 0), 0) / portfolios.length) : 0
  const templateCounts = portfolios.reduce((acc: Record<string, number>, p) => {
    const k = p.template ?? 'unknown'
    acc[k] = (acc[k] || 0) + 1
    return acc
  }, {})

  const conversionRate = users.length > 0 ? ((live.length / users.length) * 100).toFixed(1) : '0.0'

  const nameOf = async (id: string) => {
    const { data } = await db.from('portfolios').select('content, template').eq('id', id).maybeSingle()
    return { name: (data?.content as Record<string, string> | null)?.name ?? 'Unknown', template: data?.template ?? 'unknown' }
  }
  const tally = (rows: { portfolio_id: string }[] | null) => {
    const c: Record<string, number> = {}
    for (const e of rows || []) c[e.portfolio_id] = (c[e.portfolio_id] || 0) + 1
    return Object.entries(c).sort((a, b) => b[1] - a[1])
  }

  const topViewedAllTime: { name: string; views: number; template: string }[] = []
  for (const [id, count] of tally(allTimeViewEvents.data).slice(0, 5)) {
    const p = await nameOf(id)
    topViewedAllTime.push({ name: p.name, views: count, template: p.template })
  }

  let topThisWeek: { name: string; views: number } | null = null
  try {
    const [id, views] = tally(topViewedThisWeek.data)[0] ?? []
    if (id) topThisWeek = { name: (await nameOf(id)).name, views: views as number }
  } catch {
    topThisWeek = null
  }

  const newest = <T extends { created_at: string | null }>(xs: T[]) => [...xs].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
  const signups = newest(users).slice(0, 1000)
  const freeUnpublishedList = newest(users.filter((u) => !isLive(u.plan))).slice(0, 3).map((u) => ({
    email: u.email,
    days_since_signup: Math.floor((now.getTime() - new Date(u.created_at ?? nowIso).getTime()) / 86400000),
  }))
  const activeSub = (plan: string) => subs.filter((x) => x.plan === plan && x.status === 'active' && (x.expires_at ?? '') > nowIso).length

  return NextResponse.json({
    generated_at: nowIso,
    excluded: { ...pop.excluded, note: exclusionNote(pop.excluded) },
    users: {
      total: users.length,
      today: users.filter((u) => since(u.created_at, today)).length,
      last_7_days: users.filter((u) => since(u.created_at, last7)).length,
      last_30_days: users.filter((u) => since(u.created_at, last30)).length,
    },
    revenue: {
      total_ngn: (totalRevenueKobo / 100).toFixed(2),
      this_month_ngn: (monthRevenueKobo / 100).toFixed(2),
      total_payments: payments.length,
      this_month_payments: paymentsThisMonth.length,
    },
    published: {
      total: live.length,
      today: live.filter((u) => since(u.published_at, today)).length,
      last_7_days: live.filter((u) => since(u.published_at, last7)).length,
      last_30_days: live.filter((u) => since(u.published_at, last30)).length,
      conversion_rate_pct: conversionRate,
    },
    subscribers: {
      total: subscribers.length,
      today: subscribers.filter((x) => since(x.created_at, today)).length,
      last_7_days: subscribers.filter((x) => since(x.created_at, last7)).length,
    },
    portfolios: {
      total: portfolios.length,
      total_views: totalViewsResult.count ?? 0,
      avg_health_score: avgHealthScore,
      template_minimal: templateCounts['minimal'] || 0,
      template_bold: templateCounts['bold'] || 0,
    },
    subscriptions: {
      active_basic: activeSub('basic'),
      active_pro: activeSub('pro'),
      cancelled_this_month: subs.filter((x) => x.status === 'cancelled' && inMonth(x.updated_at)).length,
      expiring_in_30_days: subs.filter((x) => x.status === 'active' && (x.expires_at ?? '') > nowIso && (x.expires_at ?? '') < in30).length,
    },
    analytics: {
      unique_visitors_30d: 0, // disabled: an unbounded ip_hash fetch would be too heavy
      career_scores_this_month: careerScoresThisMonth.count || 0,
      free_unpublished_count: users.length - live.length,
      top_viewed_this_week: topThisWeek,
      free_unpublished_sample: freeUnpublishedList,
    },
    top_viewed: topViewedAllTime,
    recent_signups: signups.slice(0, 5).map((u) => ({ email: u.email, slug: u.slug, plan: u.plan, joined: u.created_at })),
    all_signups: signups.map((u) => ({ email: u.email, slug: u.slug, plan: u.plan, joined: u.created_at })),
    recent_payments: newest(payments).slice(0, 5).map((p) => ({
      amount_ngn: ((p.amount_cents || 0) / 100).toFixed(2),
      tier: p.product_tier,
      date: p.created_at,
    })),
  })
}
