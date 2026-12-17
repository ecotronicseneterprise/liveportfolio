// The site-wide share card (app/opengraph-image.tsx, served at /opengraph-image). A page that sets its own `openGraph` or
// `twitter` metadata REPLACES the inherited one, image included, so those pages must name the image again: use these.
import { SITE_URL, TAGLINE } from '@/lib/copy/positioning'

export const SITE_OG_IMAGE = { url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630, alt: `LivePortfolio: ${TAGLINE}` }
export const SITE_TWITTER_IMAGE = `${SITE_URL}/twitter-image`
