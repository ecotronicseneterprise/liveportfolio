import type { Metadata } from 'next'
import './globals.css'
import TrackingScripts from '@/components/TrackingScripts'
import ConsentBanner from '@/components/ConsentBanner'

export const metadata: Metadata = {
  title: 'LivePortfolio — Build a professional portfolio in minutes',
  description: 'Upload your CV or answer a few questions and get a live portfolio website, for your next job, client, promotion or application. Build and preview free; pay only to publish.',
  keywords: [
    'portfolio website',
    'professional portfolio',
    'online portfolio',
    'portfolio builder',
    'developer portfolio',
    'data scientist portfolio',
    'product manager portfolio',
    'CV to portfolio website',
    'portfolio for professionals',
    'portfolio for freelancers',
    'portfolio for job seekers',
    'Nigeria portfolio website',
  ],
  metadataBase: new URL('https://liveportfolio.site'),
  // the share image comes from app/opengraph-image.tsx and app/twitter-image.tsx (the real logo)
  icons: {
    icon: '/logo.svg',
  },
  openGraph: {
    title: 'LivePortfolio — Build a professional portfolio in minutes',
    description: 'Upload your CV or answer a few questions and get a live portfolio website, for your next job, client, promotion or application. Build and preview free; pay only to publish.',
    url: 'https://liveportfolio.site',
    siteName: 'LivePortfolio',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LivePortfolio — Everything you have done, in one link',
    description: 'Upload your CV or answer a few questions and get a live portfolio website. Build and preview free; pay only to publish.',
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
