'use client'
// Browser side of the funnel events: sends one of the browser-only events to /api/events for the signed-in account.
// Fire and forget: never awaited by a click handler, never shows an error, does nothing when signed out.
import { getSupabaseClient } from '@/lib/supabase'

export type BrowserEvent = 'paywall_view' | 'publish_click' | 'share_click'

export function track(name: BrowserEvent, props: { surface?: string; channel?: string } = {}): void {
  void (async () => {
    try {
      const { data } = await getSupabaseClient().auth.getSession()
      const token = data.session?.access_token
      if (!token) return
      await fetch('/api/events', {
        method: 'POST',
        keepalive: true, // still sent if the click navigates away
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name, ...props }),
      })
    } catch {
      // measurement only
    }
  })()
}
