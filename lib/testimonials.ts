// The homepage testimonials: only quotes a customer gave with consent AND the owner approved. Until the feedback flow that collects
// them ships, there are none, and the homepage section stays hidden. Never add a quote here by hand.
import type { Testimonial } from '@/components/landing/Testimonials'

export async function approvedTestimonials(): Promise<Testimonial[]> {
  return []
}
