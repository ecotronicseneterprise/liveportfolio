// The homepage testimonials: only sentences a customer gave with consent (P5 #19) AND the owner approved from the daily e-mail (P5 #23).
// A customer who did not pay (free Pro, a cohort, an invite) is labelled "Received Pro free". Never add a quote here by hand.
// Server only. If the table is missing or the read fails, there are no quotes and the homepage section stays hidden.
import type { Testimonial } from '@/components/landing/Testimonials'
import { getSupabaseAdmin } from '@/lib/supabase'

export const MAX_TESTIMONIALS = 6

type Row = { id: string; quote: string | null; display_name: string | null; display_role: string | null; gift: boolean }

export function toTestimonials(rows: Row[]): Testimonial[] {
  return rows
    .filter((r) => r.quote && r.display_name)
    .slice(0, MAX_TESTIMONIALS)
    .map((r) => ({ id: r.id, quote: r.quote!, name: r.display_name!, role: r.display_role, gift: r.gift }))
}

export async function approvedTestimonials(): Promise<Testimonial[]> {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('feedback_responses')
      .select('id, quote, display_name, display_role, gift')
      .eq('status', 'approved').eq('consent', true)
      .order('decided_at', { ascending: false })
      .limit(MAX_TESTIMONIALS)
    if (error || !data) return []
    return toTestimonials(data as Row[])
  } catch {
    return []
  }
}
