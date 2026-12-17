// /pricing: the same pricing section as the homepage, on its own page, so it can be found in search, shared as a link and read by
// AI agents. Prices and feature lists come from lib/plans.ts and lib/billing/*; the words from lib/copy/positioning.ts.
import type { Metadata } from 'next'
import Link from 'next/link'
import LandingNav from '@/components/LandingNav'
import PricingSection from '@/components/PricingSection'
import ContactLinks from '@/components/ContactLinks'
import { studioFonts as landingFonts } from '@/components/blocks/looks/fonts-studio'
// The .lpl font rules live here; without this import the page falls back to the browser's serif.
import '@/components/landing/landing.css'
import { PLANS, includedFeatures } from '@/lib/plans'
import { BRAND, PRICING_LEDE, SITE_URL, VALUE } from '@/lib/copy/positioning'
import { SITE_OG_IMAGE, SITE_TWITTER_IMAGE } from '@/lib/seo/og'

const title = `Pricing: free to build, pay only to publish | ${BRAND}`
const description = `Free to build and preview. Basic ₦${PLANS.basic.priceNgn?.toLocaleString('en-NG')} or Pro ₦${PLANS.pro.priceNgn?.toLocaleString('en-NG')}, one payment for 12 months. No automatic renewal.`

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: `${SITE_URL}/pricing` },
  openGraph: { images: [SITE_OG_IMAGE], title, description, url: `${SITE_URL}/pricing`, type: 'website' },
  twitter: { images: [SITE_TWITTER_IMAGE], card: 'summary_large_image', title, description },
}

const offersJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: BRAND,
  description: VALUE,
  url: `${SITE_URL}/pricing`,
  offers: (['basic', 'pro'] as const).map((id) => ({
    '@type': 'Offer',
    name: PLANS[id].name,
    description: `${PLANS[id].tagline} ${includedFeatures(id).map((f) => f.label).join('; ')}.`,
    price: PLANS[id].priceNgn,
    priceCurrency: 'NGN',
    url: `${SITE_URL}/pricing`,
  })),
}

export default function PricingPage() {
  return (
    <div className={`lpl ${landingFonts} min-h-screen bg-white text-[#0A0A0A] overflow-x-hidden`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(offersJsonLd) }} />
      <LandingNav />
      <main>
        <PricingSection asPage />
        <section className="w-full">
          <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <p className="text-base text-gray-700 max-w-2xl">
              {PRICING_LEDE} Questions about refunds, what happens after 12 months or your data?{' '}
              <Link href="/#faq" className="text-[#0A66C2] underline underline-offset-2 hover:text-[#084D9A]">Read the answers</Link>.
            </p>
          </div>
        </section>
      </main>
      <footer className="w-full border-t border-gray-100 bg-white">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-6 flex flex-col items-center xl:flex-row xl:justify-between gap-4 text-xs text-gray-600">
          <span>© 2026 Ecotronics Enterprise · liveportfolio.site</span>
          <ContactLinks />
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-6">
            <Link href="/" className="inline-flex min-h-11 items-center hover:text-gray-900">Home</Link>
            <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-gray-900">Terms</Link>
            <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-gray-900">Privacy</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
