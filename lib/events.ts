// Server-side funnel events (table product_events, migration supabase/manual/20261217100000_product_events.sql). Server-only.
//
// Rules:
//   - Only the names below; the database checks the same list.
//   - props: only the allow-listed keys, each a short string, number or boolean. Never CV text, portfolio text, e-mail, name or IP.
//   - Never throws and never slows the request down noticeably: a missing table or a failed insert is logged once as a warning
//     and ignored. Measurement must never break the product.
import { getSupabaseAdmin } from '@/lib/supabase'

export const EVENT_NAMES = [
  'account_created', 'cv_upload', 'generate', 'edit', 'paywall_view', 'publish_click',
  'pay_start', 'pay_success', 'claim_reserve', 'claim_publish', 'survey_answered',
  'share_click', 'invite_sent', 'invite_used',
] as const
export type EventName = (typeof EVENT_NAMES)[number]

/** The only keys an event may carry. Values are cut to 40 characters. */
export const PROP_KEYS = ['tier', 'source', 'format', 'channel', 'surface', 'use_case', 'offer', 'outcome', 'template'] as const
type PropKey = (typeof PROP_KEYS)[number]
export type EventProps = Partial<Record<PropKey, string | number | boolean>>

export function cleanProps(props: Record<string, unknown> = {}): EventProps {
  const out: EventProps = {}
  for (const k of PROP_KEYS) {
    const v = props[k]
    if (typeof v === 'string') out[k] = v.slice(0, 40)
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v
    else if (typeof v === 'boolean') out[k] = v
  }
  return out
}

export const isEventName = (n: unknown): n is EventName => typeof n === 'string' && (EVENT_NAMES as readonly string[]).includes(n)

let warned = false

/** Record one event. Awaitable but safe to fire and forget; resolves to whether a row was written. */
export async function logEvent(name: EventName, userId: string | null, props?: Record<string, unknown>): Promise<boolean> {
  if (!isEventName(name)) return false
  try {
    const { error } = await getSupabaseAdmin().from('product_events').insert({ name, user_id: userId, props: cleanProps(props) })
    if (error) {
      if (!warned) { console.warn(`[events] not recorded (${error.code ?? 'error'}); is product_events created?`); warned = true }
      return false
    }
    return true
  } catch {
    if (!warned) { console.warn('[events] not recorded (exception)'); warned = true }
    return false
  }
}
