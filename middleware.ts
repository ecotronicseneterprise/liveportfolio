// This is the routing brain.
// clifford.liveportfolio.site → rewrites to /portfolio/clifford
// liveportfolio.site → main app routes normally
import { NextRequest, NextResponse } from 'next/server'
import { bearerToken, isAssistantToken } from '@/lib/mcp/token'

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'liveportfolio.site'

// With NEXT_PUBLIC_ONBOARDING_V2=true the old 4-step wizard must not be reachable: /create goes to the account-first flow.
// The query string is kept (?ref= affiliate, ?invite=, ?bootcamp= are captured on the account step). Applies on every host
// EXCEPT a user's portfolio subdomain (slug.liveportfolio.site/create is that portfolio's own path), so it also covers
// localhost and Vercel preview URLs.
const ONBOARDING_V2 = process.env.NEXT_PUBLIC_ONBOARDING_V2 === 'true'

export function middleware(req: NextRequest) {
  const host = req.headers.get('host') || ''
  const { pathname } = req.nextUrl

  // Token isolation: a token issued to an AI assistant (OAuth client) is refused on EVERY /api route. Only /mcp accepts it.
  if (pathname.startsWith('/api/') && isAssistantToken(bearerToken(req.headers.get('authorization')))) {
    return NextResponse.json({ error: 'assistant_token_not_allowed' }, { status: 401 })
  }

  // Strip port for local dev
  const hostname = host.split(':')[0]

  const isPortfolioSubdomain = hostname.endsWith(`.${ROOT_DOMAIN}`) && hostname !== `www.${ROOT_DOMAIN}`
  if (ONBOARDING_V2 && !isPortfolioSubdomain && (pathname === '/create' || pathname === '/create/')) {
    const url = req.nextUrl.clone()
    url.pathname = '/create/account'
    return NextResponse.redirect(url)
  }

  // Local development: treat as main app
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return NextResponse.next()
  }

  // Main domain: liveportfolio.site or www.liveportfolio.site → route normally
  if (hostname === ROOT_DOMAIN || hostname === `www.${ROOT_DOMAIN}`) {
    // Allow /{slug} on the main domain as a short link to /portfolio/{slug}
    // Example: https://liveportfolio.site/benedicta -> /portfolio/benedicta
    const normalizedPath =
      pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname

    const isSingleSegment =
      normalizedPath.startsWith('/') &&
      normalizedPath.indexOf('/', 1) === -1 &&
      normalizedPath.length > 1

    if (isSingleSegment) {
      const slug = normalizedPath.slice(1)
      const reserved = new Set([
        'admin',
        'api',
        'auth',
        'blog',
        'checkout',
        'create',
        'design-review',
        'cv-to-portfolio',
        'dashboard',
        'free-portfolio-website',
        'bootcamp',
        'invite',
        'what-is-a-portfolio',
        'login',
        'portfolio',
        'portfolio-builder',
        'preview',
        'pricing',
        'privacy',
        'reset-password',
        'terms',
        'test-templates',
        '_next',
        'favicon.ico',
        'robots.txt',
        'sitemap.xml',
        // Next's generated social image has no file extension; it is not a portfolio slug.
        'opengraph-image',
        'portfolio-for',
        'mcp',
        'connect',
        '.well-known',
        'oauth',
        'docs',
        'schema',
        'skills',
        'openapi.json',
        'llms.txt',
        'twitter-image',
      ])

      const looksLikeFile = slug.includes('.')

      if (!reserved.has(slug) && !looksLikeFile) {
        const url = req.nextUrl.clone()
        url.pathname = `/portfolio/${slug}`
        return NextResponse.rewrite(url)
      }
    }

    return NextResponse.next()
  }

  // Subdomain: *.liveportfolio.site → rewrite to /portfolio/[slug]
  if (hostname.endsWith(`.${ROOT_DOMAIN}`)) {
    const slug = hostname.replace(`.${ROOT_DOMAIN}`, '').toLowerCase()

    // Don't rewrite internal Next.js paths
    // robots.txt and sitemap.xml are the site's own files, not pages of this portfolio: they are served on every host, so a crawler that
    // reads name.liveportfolio.site/robots.txt gets the real rules (and the one sitemap, which lists only liveportfolio.site/name).
    if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname === '/favicon.ico' || pathname === '/robots.txt' || pathname === '/sitemap.xml') {
      return NextResponse.next()
    }

    const url = req.nextUrl.clone()
    url.pathname = `/portfolio/${slug}${pathname === '/' ? '' : pathname}`
    return NextResponse.rewrite(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
