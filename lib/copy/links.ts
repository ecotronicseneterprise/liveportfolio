// Adds ?src= to our own sign-up links, so account_created records which part of the site brought the person
// (lib/onboarding/attribution.ts captures it; the daily report can then compare hero, steps, final, pricing, …).
export function withSrc(href: string, src: string): string {
  return `${href}${href.includes('?') ? '&' : '?'}src=${encodeURIComponent(src)}`
}
