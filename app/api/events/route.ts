// POST /api/events { name, surface? }: the few funnel events only the browser can see (the paywall was shown, a Publish button was
// clicked, a share button was clicked). Signed-in accounts only; the event is stored against the account, never with page text.
// Every other event is recorded on the server where it happens (lib/events.ts). Always answers 204 so tracking never shows an error.
import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/server-auth'
import { allow } from '@/lib/connectors/limits'
import { logEvent, type EventName } from '@/lib/events'

export const dynamic = 'force-dynamic'

const BROWSER_EVENTS: readonly EventName[] = ['paywall_view', 'publish_click', 'share_click']
const PER_USER_PER_HOUR = 60

const done = () => new NextResponse(null, { status: 204 })

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: { name?: unknown; surface?: unknown; channel?: unknown }
  try { body = await req.json() } catch { return done() }
  const name = body.name as EventName
  if (!BROWSER_EVENTS.includes(name)) return done()
  if (!allow(`events:${user.id}`, PER_USER_PER_HOUR, 60 * 60 * 1000)) return done()
  await logEvent(name, user.id, { surface: body.surface, channel: body.channel })
  return done()
}
