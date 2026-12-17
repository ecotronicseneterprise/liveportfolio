import type { Metadata } from 'next'
import './globals.css'
import TrackingScripts from '@/components/TrackingScripts'
import ConsentBanner from '@/components/ConsentBanner'
import { BRAND, META_DESCRIPTION, META_TITLE, SITE_URL } from '@/lib/copy/positioning'

export const metadata: Metadata = {
  // The words come from lib/copy/positioning.ts, so every page that does not set its own says the same thing.
  title: META_TITLE,
  description: META_DESCRIPTION,
  keywords: [
    'portfolio website',
    'professional portfolio',
    'online portfolio',
    'CV to portfolio website',
    'personal website',
    'portfolio for freelancers',
    'portfolio for consultants',
    'portfolio for graduates',
    'portfolio for creatives',
    'portfolio for professionals',
    'Nigeria portfolio website',
  ],
  metadataBase: new URL('https://liveportfolio.site'),
  // the share image comes from app/opengraph-image.tsx and app/twitter-image.tsx (the real logo)
  icons: {
    icon: '/logo.svg',
  },
  openGraph: {
    title: META_TITLE,
    description: META_DESCRIPTION,
    url: SITE_URL,
    siteName: BRAND,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: META_TITLE,
    description: META_DESCRIPTION,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <TrackingScripts />
        <main>{children}</main>
        <ConsentBanner />
      </body>
    </html>
  )
}
