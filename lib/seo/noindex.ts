// Portfolio addresses that must not be in search engines: the invented demo people and the owner's internal test pages.
// An explicit list, decided by the owner (2026-12-17), NOT the metrics exclusion rules: those also leave out the owner's own
// address, and /cliffordnwanna is a real portfolio that should be found. Real users stay indexable until the per-user
// "hide from search engines" switch exists. Used by app/sitemap.ts (left out) and app/portfolio/[slug]/page.tsx (noindex).
export const NOINDEX_SLUGS: ReadonlySet<string> = new Set([
  // demo profiles (invented people)
  'james-chen', 'sofia-martinez', 'fatima-hassan', 'david-mensah',
  'priya-sharma', 'chidi-okafor', 'michael-roberts', 'elena-vasquez',
  // internal test pages
  'supportt', 'upjobs',
])

export const isNoindexSlug = (slug: string | null | undefined): boolean => !!slug && NOINDEX_SLUGS.has(slug.toLowerCase())
