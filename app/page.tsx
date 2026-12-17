import { CREATE_HREF } from '@/lib/onboarding/entry'
import CookieSettingsLink from '@/components/CookieSettingsLink'
import type { Metadata } from 'next'
import Link from 'next/link'
import LandingNav from '@/components/LandingNav'

export const metadata: Metadata = {
  title: { absolute: META_TITLE },
  description: META_DESCRIPTION,
  openGraph: { title: META_TITLE, description: META_DESCRIPTION, url: SITE_URL },
  twitter: { title: META_TITLE, description: META_DESCRIPTION },
  alternates: {
    canonical: 'https://liveportfolio.site',
  },
}
import ContactLinks from '@/components/ContactLinks'
import PricingSection from '@/components/PricingSection'
import HeroSpecimen from '@/components/landing/HeroSpecimen'
import LooksSection from '@/components/landing/LooksSection'
import UseCases from '@/components/landing/UseCases'
import Features from '@/components/landing/Features'
import Testimonials from '@/components/landing/Testimonials'
import { approvedTestimonials } from '@/lib/testimonials'
import { studioFonts as landingFonts } from '@/components/blocks/looks/fonts-studio'
import { t } from '@/lib/onboarding/t'
import { FAQ, faqJsonLd } from '@/components/landing/faq'
import Steps from '@/components/landing/Steps'
import { withSrc } from '@/lib/copy/links'
import { AUDIENCE, CTA, CTA_NOTE, FINAL_BODY, FINAL_NOTE, FINAL_TITLE, LONG_DESCRIPTION, META_DESCRIPTION, META_TITLE, SITE_URL, TAGLINE, VALUE } from '@/lib/copy/positioning'

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'LivePortfolio',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: 'https://liveportfolio.site',
  description: LONG_DESCRIPTION,
  audience: {
    '@type': 'Audience',
    audienceType: AUDIENCE,
  },
}

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'LivePortfolio',
  url: 'https://liveportfolio.site',
  description: META_DESCRIPTION,
  logo: {
    '@type': 'ImageObject',
    url: 'https://liveportfolio.site/logo-1024.png',
  },
  sameAs: [],
}

const speakableJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  speakable: {
    '@type': 'SpeakableSpecification',
    cssSelector: ['h1', 'h2', '.speakable'],
  },
  url: 'https://liveportfolio.site',
}


// Approved testimonials (lib/testimonials.ts) are read at most once an hour.
export const revalidate = 3600

export default async function LandingPage() {
  const testimonials = await approvedTestimonials()
  return (
    <div className={`lpl ${landingFonts} min-h-screen bg-white text-[#0A0A0A] overflow-x-hidden`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(speakableJsonLd) }}
      />

      {/* ── Nav ── */}
      <LandingNav />

      {/* ── Hero: the headline, and a real portfolio drawn by the block renderer (invented person) with a CSS-only switch between the three looks ── */}
      <section className="w-full border-b border-gray-100">
        <div className="w-full px-6 sm:px-10 lg:px-16 pt-8 sm:pt-14 lg:pt-20 pb-12 lg:pb-20 hero-grid">
          <div className="flex flex-col">
            <h1 className="hero-h1">{TAGLINE}</h1>
            <p className="speakable hero-body">{VALUE}</p>
            <div>
              <Link href={withSrc(CREATE_HREF, 'hero')} className="hero-cta">{CTA}</Link>
            </div>
            <p className="hero-note">{CTA_NOTE}</p>
          </div>
          <HeroSpecimen />
        </div>
      </section>

      {/* ── One page, many reasons: four uses, the evidence only with the job one ── */}
      <UseCases />

      {/* ── How it works: three steps ── */}
      <Steps />

      {/* ── Your work changes: keeping it current, what it does after you share it ── */}
      <Features />

      {/* ── Testimonials beside it: consented and approved only; renders nothing when there are none ── */}
      <Testimonials items={testimonials} />

      {/* ── The three looks ── */}
      <LooksSection />

      {/* ── Pricing ── */}
      <PricingSection />

      {/* ── FAQ ── */}
      <section id="faq" className="w-full border-b border-gray-100">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-14 sm:py-20">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-8 leading-tight">{t('landing.faqTitle')}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 border border-gray-100 rounded-2xl overflow-hidden">
            {FAQ.map((item, i) => (
              <details
                key={item.q}
                className={`group bg-white${i % 2 === 0 ? ' lg:border-r border-gray-100' : ''}${i < FAQ.length - 2 ? ' border-b border-gray-100' : ''}`}
              >
                <summary className="flex items-center justify-between px-6 sm:px-8 py-5 cursor-pointer list-none gap-4">
                  <span className="text-sm font-semibold text-gray-900">{item.q}</span>
                  <span className="text-gray-600 group-open:rotate-180 transition-transform text-xs flex-shrink-0">▼</span>
                </summary>
                <div className="px-6 sm:px-8 pb-5 text-base text-gray-600 leading-[1.7]">{item.node ?? item.text}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Assistant connection ── */}
      <section id="assistant" className="w-full bg-gray-50 border-t border-gray-100">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-16 sm:py-20 lg:flex lg:flex-col lg:items-center lg:text-center">
          <p className="text-sm font-semibold text-[#0A66C2] mb-2">New for Pro</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] leading-tight mb-3">Tell your AI you got certified.<br />It&apos;s on your portfolio.</h2>
          <p className="text-lg text-gray-600 max-w-2xl mb-8">Connect Claude or ChatGPT once, then just chat. New job, new certification, new project: say it, and it is on your portfolio.</p>

          <div className="w-full max-w-md rounded-2xl bg-white border border-gray-200 p-4 text-left shadow-sm mb-8">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-[#0A66C2] px-4 py-2 text-sm text-white">I just passed the Azure AI-102 exam.</p>
            <p className="mt-3 w-fit max-w-[90%] rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-2 text-sm text-gray-800">Congratulations! I added &ldquo;Azure AI Engineer Associate (AI-102)&rdquo; to your LivePortfolio. Say &ldquo;undo&rdquo; if you want it removed.</p>
          </div>

          <ol className="grid w-full max-w-3xl gap-4 text-left sm:grid-cols-3 mb-8">
            <li className="rounded-2xl bg-white border border-gray-200 p-4"><span className="text-sm font-bold text-[#0A66C2]">1</span><p className="mt-1 font-semibold text-[#0A0A0A]">Copy your address</p><p className="text-sm text-gray-600">One line, shown on the connect page.</p></li>
            <li className="rounded-2xl bg-white border border-gray-200 p-4"><span className="text-sm font-bold text-[#0A66C2]">2</span><p className="mt-1 font-semibold text-[#0A0A0A]">Add it to Claude or ChatGPT</p><p className="text-sm text-gray-600">The connect page has the steps for each.</p></li>
            <li className="rounded-2xl bg-white border border-gray-200 p-4"><span className="text-sm font-bold text-[#0A66C2]">3</span><p className="mt-1 font-semibold text-[#0A0A0A]">Just chat</p><p className="text-sm text-gray-600">Every change can be undone.</p></li>
          </ol>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a href="/connect#claude" className="inline-flex min-h-12 items-center px-6 py-3 bg-[#0A66C2] text-white text-base font-bold rounded-full hover:bg-[#084D9A] transition-colors">Connect Claude</a>
            <a href="/connect#chatgpt" className="inline-flex min-h-12 items-center px-6 py-3 border border-gray-300 bg-white text-[#0A0A0A] text-base font-bold rounded-full hover:bg-gray-100 transition-colors">Connect ChatGPT</a>
          </div>
          <p className="text-sm text-gray-500 mt-4">Nothing is removed without your approval. It can never publish or touch billing.</p>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="w-full">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-16 sm:py-24 lg:text-center lg:flex lg:flex-col lg:items-center">
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#0A0A0A] leading-tight mb-4">
            {FINAL_TITLE}
          </h2>
          <p className="text-lg sm:text-xl font-medium text-gray-600 mb-8">
            {FINAL_BODY}
          </p>
          <Link
            href={withSrc(CREATE_HREF, 'final')}
            className="inline-flex items-center gap-2 px-8 py-4 bg-[#0A66C2] text-white text-base font-bold rounded-full hover:bg-[#084D9A] transition-colors"
          >
            {CTA}
          </Link>
          <p className="text-sm text-gray-600 mt-4">{FINAL_NOTE}</p>
        </div>
      </section>

      {/* ── SEO prose — crawlable, not visually prominent ── */}
      <section className="w-full border-t border-gray-50 bg-white">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12 lg:text-center lg:flex lg:flex-col lg:items-center">
          <h2 className="text-sm font-semibold text-gray-600 mb-4">What LivePortfolio is</h2>
          <p className="text-sm text-gray-600 leading-relaxed max-w-[34rem]">{LONG_DESCRIPTION}</p>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="w-full border-t border-gray-100 bg-white">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-6 flex flex-col items-center xl:flex-row xl:justify-between gap-4 text-xs text-gray-600">
          <span className="text-center xl:text-left">© 2026 Ecotronics Enterprise · liveportfolio.site</span>

          {/* Contact links */}
          <ContactLinks />

          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
            <a href="/docs" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-gray-900 transition-colors">Docs</a>
            <a href="/portfolio-for" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-gray-900 transition-colors">By profession</a>
            <a href="/blog" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-gray-900 transition-colors">Blog</a>
            <a href="/terms" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-gray-900 transition-colors">Terms</a>
            <a href="/privacy" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-gray-900 transition-colors">Privacy</a>
            <CookieSettingsLink className="inline-flex items-center whitespace-nowrap hover:text-gray-900 transition-colors" />
            <a href="https://ecotronicsenterprise.com" className="inline-flex min-h-11 items-center whitespace-nowrap hover:text-gray-900 transition-colors">Ecotronics</a>
          </nav>
        </div>
      </footer>

    </div>
  )
}
