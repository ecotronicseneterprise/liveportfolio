import { CREATE_HREF } from '@/lib/onboarding/entry'
import CookieSettingsLink from '@/components/CookieSettingsLink'
import { BILLING_COPY } from '@/lib/billing/copy'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import LandingNav from '@/components/LandingNav'
import LocalisedPrice from '@/components/LocalisedPrice'

export const metadata: Metadata = {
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

const CV_EXPORT_FAQ = {
  q: 'Can I download a CV from my portfolio?',
  a: 'Yes. Download a PDF CV on any plan, including Free. Pro also includes an editable Word (.docx) CV. Each download uses your saved portfolio, so save your changes first. Find Your CV under Dashboard > My Portfolio. You do not need to publish your portfolio to download a CV.',
}

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What is LivePortfolio?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'LivePortfolio is an AI-powered portfolio builder that turns your CV into a professional portfolio website in minutes. Upload your CV, the AI writes your story, and you get a live portfolio at liveportfolio.site/yourname — no design skills or coding required.',
      },
    },
    {
      '@type': 'Question',
      name: 'How long does it take to create a portfolio with LivePortfolio?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Most users go from CV upload to a finished, previewable portfolio in under 5 minutes. The AI generation takes 10–15 seconds. Publishing takes as long as choosing a plan.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is LivePortfolio free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Building and previewing your portfolio is completely free — no credit card required. You only pay when you are ready to publish your portfolio live and make it shareable. Plans start from ₦15,000 for 12 months (about $10, charged in Naira).',
      },
    },
    {
      '@type': 'Question',
      name: CV_EXPORT_FAQ.q,
      acceptedAnswer: { '@type': 'Answer', text: CV_EXPORT_FAQ.a },
    },
    {
      '@type': 'Question',
      name: 'Can I update my portfolio from ChatGPT or Claude?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, on the Pro plan. Connect your assistant once, then tell it about a new job, certification or project and it adds it to your portfolio. Every change can be undone, and removals and new links need your approval. It cannot publish your portfolio or change your address.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use my own domain name with LivePortfolio?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Your portfolio publishes at liveportfolio.site/yourname by default. Custom domains are not available yet.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is LivePortfolio a good alternative to Wix for professionals?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, especially if you want speed over total design control. Wix gives you a blank canvas and hours of work. LivePortfolio gives you a finished, AI-written portfolio in minutes, built for professionals in any field who need to show their work, not for general websites.',
      },
    },
    {
      '@type': 'Question',
      name: 'LivePortfolio vs Canva: which is better for a portfolio?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Canva produces beautiful PDF documents, not real websites. A Canva portfolio cannot be linked to directly, does not appear in Google search results for your name, and gives you no data on who viewed it. LivePortfolio builds an actual website with its own link, and on Pro you can see who is viewing it. That is better for any situation where you need to send a portfolio link.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is LivePortfolio better than just using a LinkedIn profile?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'LinkedIn is where people find you. LivePortfolio is what you show them once they do, whether they are a recruiter, a client, your manager or an admissions panel. A LinkedIn profile follows LinkedIn\'s layout and competes for attention within their platform. Your LivePortfolio is your own page, at your own address, and on Pro it shows which countries your visitors come from and what brought them.',
      },
    },
    {
      '@type': 'Question',
      name: 'What makes LivePortfolio different from other portfolio builders?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Three things: it writes your portfolio from your CV, so you start from a finished draft, not a blank page; on Pro you can see which countries your visitors come from and what brought them; and it is built for professionals in any field who need to show their work, not for general website creation.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does LivePortfolio work for professionals in Nigeria?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes. Basic is ₦15,000 for 12 months (about $10, charged in Naira), and you pay through Paystack. Your portfolio works for local and international audiences alike.',
      },
    },
    {
      '@type': 'Question',
      name: 'How does the AI career score work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'When your portfolio is published, LivePortfolio analyses it across key dimensions — completeness, project depth, skills clarity, and professional presentation — and gives you a score out of 100. Clicking any gap in the score takes you directly to the section to improve it.',
      },
    },
  ],
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'LivePortfolio',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: 'https://liveportfolio.site',
  description: 'Upload your CV or answer a few questions and get a live portfolio website. Build and preview free; pay only to publish.',
  audience: {
    '@type': 'Audience',
    audienceType: 'Professionals in any field: employees, job seekers, freelancers and consultants, students and graduates, career switchers',
  },
}

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'LivePortfolio',
  url: 'https://liveportfolio.site',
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


const FAQ_ITEMS: { q: string; a: ReactNode }[] = [
  {
    q: 'What is LivePortfolio?',
    a: 'LivePortfolio is an AI-powered portfolio builder that turns your CV into a professional portfolio website in minutes. Upload your CV, the AI writes your story, and you get a live portfolio at liveportfolio.site/yourname — no design skills or coding required.',
  },
  {
    q: 'How long does it take to create a portfolio with LivePortfolio?',
    a: 'Most users go from CV upload to a finished, previewable portfolio in under 5 minutes. The AI generation takes 10–15 seconds. Publishing takes as long as choosing a plan.',
  },
  {
    q: 'Is LivePortfolio free?',
    a: <>Building and previewing your portfolio is completely free — no credit card required. You only pay when you are ready to publish. Plans start from <LocalisedPrice ngn="₦15,000 for 12 months" usd="$10" />.</>,
  },
  {
    q: 'Can I update my portfolio from ChatGPT or Claude?',
    a: 'Yes, on the Pro plan. Connect your assistant once, then tell it about a new job, certification or project and it adds it to your portfolio. Every change can be undone, and removals and new links need your approval. It cannot publish your portfolio or change your address.',
  },
  CV_EXPORT_FAQ,
  {
    q: 'Can I use my own domain name with LivePortfolio?',
    a: 'Your portfolio publishes at liveportfolio.site/yourname by default. Custom domains are not available yet.',
  },
  {
    q: 'Is LivePortfolio a good alternative to Wix for professionals?',
    a: 'Yes, especially if you want speed over total design control. Wix gives you a blank canvas and hours of work. LivePortfolio gives you a finished, AI-written portfolio in minutes, built for professionals in any field who need to show their work, not for general websites.',
  },
  {
    q: 'LivePortfolio vs Canva: which is better for a portfolio?',
    a: 'Canva produces beautiful PDF documents, not real websites. A Canva portfolio cannot be linked to directly, does not appear in Google search results for your name, and gives you no data on who viewed it. LivePortfolio builds an actual website with its own link, and on Pro you can see who is viewing it.',
  },
  {
    q: 'Is LivePortfolio better than just using a LinkedIn profile?',
    a: 'LinkedIn is where people find you. LivePortfolio is what you show them once they do, whether they are a recruiter, a client, your manager or an admissions panel. It is your own page, at your own address, and on Pro it shows which countries your visitors come from and what brought them.',
  },
  {
    q: 'What makes LivePortfolio different from other portfolio builders?',
    a: 'Three things: it writes your portfolio from your CV, so you start from a finished draft, not a blank page; on Pro you can see which countries your visitors come from and what brought them; and it is built for professionals in any field who need to show their work, not for general website creation.',
  },
  {
    q: 'Does LivePortfolio work for professionals in Nigeria?',
    a: <>Yes. Plans are priced in Naira (<LocalisedPrice ngn="₦15,000 for 12 months for Basic" usd="$10" />), and you pay through Paystack. Your portfolio works for local and international audiences alike.</>,
  },
  {
    q: 'How does the AI career score work?',
    a: 'When your portfolio is published, LivePortfolio analyses it across key dimensions — completeness, project depth, skills clarity, and professional presentation — and gives you a score out of 100. Clicking any gap takes you directly to the section to improve it.',
  },
]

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
            <h1 className="hero-h1">{t('landing.h1')}</h1>
            <p className="hero-body">{t('landing.heroBody')}</p>
            <p className="speakable hero-lead">{t('landing.speakable')}</p>
            <p className="hero-aud">{t('landing.heroAudience')}</p>
            <div>
              <Link href={CREATE_HREF} className="hero-cta">{t('landing.cta')}</Link>
            </div>
            <p className="hero-note">{t('landing.ctaNote')}</p>
          </div>
          <HeroSpecimen />
        </div>
      </section>

      {/* ── Who it's for: five uses, the evidence only with the job one ── */}
      <UseCases />

      {/* ── How it works ── */}
      <section className="w-full border-b border-gray-100">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-14 sm:py-20">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-8 leading-tight">{t('landing.howTitle')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-0 border border-gray-200 rounded-2xl overflow-hidden">
            {[
              {
                step: '01',
                title: 'Tell us about your work',
                desc: 'Add your experience, projects, and bio. Upload your CV to auto-fill. Takes about 3 minutes.',
              },
              {
                step: '02',
                title: 'We tell your story',
                desc: 'We turn your experience into a finished portfolio draft. Writing about yourself is usually the hardest part; you start from a draft instead of a blank page.',
              },
              {
                step: '03',
                title: 'Publish and share',
                desc: 'Get a live portfolio link for your CV, LinkedIn, proposals, applications and email signature. Update it anytime, and your changes go live straight away.',
              },
            ].map((item, i) => (
              <div
                key={item.step}
                className={`p-8 sm:p-10 bg-white${i < 2 ? ' border-b sm:border-b-0 sm:border-r border-gray-200' : ''}`}
              >
                <div className="text-sm font-bold text-[#084D9A] mb-4" aria-hidden="true">{item.step}</div>
                <h3 className="text-lg font-bold text-gray-900 mb-3">{item.title}</h3>
                <p className="text-base text-gray-500 leading-[1.7]">{item.desc}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-600 mt-6">
            Not sure <Link href="/what-is-a-portfolio" className="text-[#0A66C2] underline underline-offset-2 hover:text-[#084D9A]">what a portfolio is</Link> and whether you need one? We explain it here.
          </p>
        </div>
      </section>

      {/* ── What it does after you share it ── */}
      <Features />

      {/* ── The three looks ── */}
      <LooksSection />

      {/* ── Pricing ── */}
      <PricingSection />

      {/* ── Testimonials: consented and approved only; renders nothing when there are none ── */}
      <Testimonials items={testimonials} />

      {/* ── FAQ ── */}
      <section className="w-full border-b border-gray-100">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-14 sm:py-20">
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0A0A0A] mb-8 leading-tight">{t('landing.faqTitle')}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 border border-gray-100 rounded-2xl overflow-hidden">
            {FAQ_ITEMS.map((item, i) => (
              <details
                key={item.q}
                className={`group bg-white${i % 2 === 0 ? ' lg:border-r border-gray-100' : ''}${i < FAQ_ITEMS.length - 2 ? ' border-b border-gray-100' : ''}`}
              >
                <summary className="flex items-center justify-between px-6 sm:px-8 py-5 cursor-pointer list-none gap-4">
                  <span className="text-sm font-semibold text-gray-900">{item.q}</span>
                  <span className="text-gray-600 group-open:rotate-180 transition-transform text-xs flex-shrink-0">▼</span>
                </summary>
                <div className="px-6 sm:px-8 pb-5 text-base text-gray-600 leading-[1.7]">{item.a}</div>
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
            Your work is already valuable.<br />It just needs to be seen.
          </h2>
          <p className="text-lg sm:text-xl font-medium text-gray-600 mb-8">
            Build your professional portfolio today and give recruiters, clients, and collaborators a reason to remember you.
          </p>
          <Link
            href={CREATE_HREF}
            className="inline-flex items-center gap-2 px-8 py-4 bg-[#0A66C2] text-white text-base font-bold rounded-full hover:bg-[#084D9A] transition-colors"
          >
            Build My Portfolio →
          </Link>
          <p className="text-sm text-gray-500 mt-4">{BILLING_COPY.landingNote}</p>
        </div>
      </section>

      {/* ── SEO prose — crawlable, not visually prominent ── */}
      <section className="w-full border-t border-gray-50 bg-white">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12 lg:text-center lg:flex lg:flex-col lg:items-center">
          <h2 className="text-sm font-semibold text-gray-600 mb-4">A portfolio website for professionals in any field</h2>
          <p className="text-sm text-gray-600 leading-relaxed max-w-[34rem]">
            LivePortfolio helps anyone build a professional portfolio website. No design or coding skills needed.
            Upload your CV or answer a few questions, and we tell your story. Transforming your raw experience into polished, professional copy.
            Share your portfolio link on LinkedIn, via WhatsApp, in job applications, or anywhere you want to be found.
            On Pro, see which countries your visitors come from and what brought them there.
            Whether you are looking for work, winning clients, growing in your current role or applying to study, your online presence starts here.
            Free to preview. No credit card needed.
          </p>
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
