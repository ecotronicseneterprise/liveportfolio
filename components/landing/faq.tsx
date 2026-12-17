// The homepage FAQ: ONE list, used for both the visible questions and the FAQPage structured data, so the two can never drift apart.
// Every answer describes what the code does today. Sources: plans and prices lib/plans.ts; billing wording lib/billing/copy.ts; the
// checklist score lib/dashboard/intelligence.ts (portfolioIntelligence, the dashboard's Portfolio strength); the Pro career score app/api/score/route.ts (presence 25, projects 35,
// experience 25, skills 15); expiry app/api/cron/expire-plans/route.ts (3 days' grace). Do not promise reminder e-mails before a plan
// ends: they are not built (docs/payment-redesign.md 2.6).
import type { ReactNode } from 'react'
import { BILLING_COPY } from '@/lib/billing/copy'
import LocalisedPrice from '@/components/LocalisedPrice'
import { CANVA_SOURCE } from '@/components/landing/UseCases'

export type FaqItem = { q: string; text: string; node?: ReactNode }

const link = 'text-[#0A66C2] underline underline-offset-2 hover:text-[#084D9A]'

export const FAQ: FaqItem[] = [
  {
    q: 'Who is LivePortfolio for?',
    text: 'Anyone who does good work and has no portfolio to show for it, in any field: people looking for a job, freelancers and consultants winning clients, employees growing in their role, students applying to study or for a scholarship or visa, and people who speak or network. If you have a CV, you have enough to start.',
  },
  {
    q: 'I already have a job. Why would I need a portfolio?',
    text: 'A portfolio is a record of what you have done, kept up to date. It helps at performance reviews and promotion time, when you move to another team, when a side client or an event organiser asks what you do, and when an unexpected opportunity comes up. Opportunities rarely wait for you to update your CV.',
  },
  {
    q: 'Do people actually look at portfolios?',
    text: 'For hiring, yes: in a Canva survey from January 2025, 72% of hiring managers said they prefer candidates who show a portfolio, while only 35% of job seekers have one. For clients, selection panels and event organisers we do not know of a reliable figure. What we can say is that a link is easier to open than an attachment, and on Pro you can see whether yours was opened.',
    node: <>For hiring, yes: in a <a href={CANVA_SOURCE} target="_blank" rel="noopener noreferrer" className={link}>Canva survey from January 2025</a>, 72% of hiring managers said they prefer candidates who show a portfolio, while only 35% of job seekers have one. For clients, selection panels and event organisers we do not know of a reliable figure. What we can say is that a link is easier to open than an attachment, and on Pro you can see whether yours was opened.</>,
  },
  {
    q: 'Do I need to be a developer or a designer?',
    text: 'No. LivePortfolio is for professionals in any field, and you do not need design or coding skills. Upload your CV or answer a few questions, and you get a finished draft you can edit. Links such as GitHub are optional.',
  },
  {
    q: 'What is LivePortfolio?',
    text: 'LivePortfolio turns your CV, or your answers to a few questions, into a portfolio website with its own link at liveportfolio.site/yourname. You build and preview it free, and pay only when you want to publish it.',
  },
  {
    q: 'How long does it take?',
    text: 'Usually a few minutes: upload your CV or answer a few questions, review the draft, and preview it. Publishing takes as long as paying.',
  },
  {
    q: 'Can I publish for free?',
    text: 'Building, editing, previewing and downloading a PDF CV are free. Publishing your portfolio at its own link needs Basic (₦15,000) or Pro (₦45,000), each one payment for 12 months. Some partner programmes include a plan for their members.',
    node: <>Building, editing, previewing and downloading a PDF CV are free. Publishing your portfolio at its own link needs Basic (<LocalisedPrice ngn="₦15,000" usd="$10" />) or Pro (<LocalisedPrice ngn="₦45,000" usd="$30" />), each one payment for 12 months. Some partner programmes include a plan for their members.</>,
  },
  {
    q: 'What happens after 12 months?',
    text: 'Your plan does not renew automatically, so nothing is charged. You can renew from your dashboard at any time; renewing adds 12 months to the time you have left. If you do not renew, your page stops being public a few days after the end date. Your portfolio stays in your account, and you can still edit it and publish it again later.',
  },
  {
    q: 'Can I get a refund?',
    text: BILLING_COPY.faqCancel,
  },
  {
    q: 'What does the score measure?',
    text: 'Your dashboard shows a portfolio strength score out of 100: the share of 19 checks your portfolio passes. They cover who you are (name, role, headline, photo, location, contact e-mail and an About section), your projects (a named project, what it was for, its outcome and a link), your background (experience or education, with some detail), your skills (at least five) and next steps (three or more projects, a result with a real figure, a project image, eight or more skills, and a certification, award or testimonial). The score stops at 95, because there is always something newer to add. Each missing item has a button that takes you straight to the field. Pro also gives a weekly career score out of 100 across presence, projects, experience and skills, with a short summary of what to improve.',
  },
  {
    q: 'Who can see my portfolio and my data?',
    text: 'Until you publish, only you can see your portfolio. Once published, anyone with the link can see it and search engines can find it. On Pro, visit statistics show you country, source and timing; we store a one-way hash of each visitor\'s IP address, never the address itself. To write your draft, your name and work details are sent to OpenAI. Your e-mail address is not, and when you import a CV, contact details such as your e-mail and phone number are replaced with placeholders before it is sent. You can delete your account and portfolio from your dashboard. Details are in our Privacy Policy.',
    node: <>Until you publish, only you can see your portfolio. Once published, anyone with the link can see it and search engines can find it. On Pro, visit statistics show you country, source and timing; we store a one-way hash of each visitor&apos;s IP address, never the address itself. To write your draft, your name and work details are sent to OpenAI. Your e-mail address is not, and when you import a CV, contact details such as your e-mail and phone number are replaced with placeholders before it is sent. You can delete your account and portfolio from your dashboard. Details are in our <a href="/privacy" className={link}>Privacy Policy</a>.</>,
  },
  {
    q: 'Can I download a CV from my portfolio?',
    text: 'Yes. Download a PDF CV on any plan, including Free. Pro also includes an editable Word (.docx) CV. Each download uses your saved portfolio, so save your changes first. Find Your CV under Dashboard > My Portfolio. You do not need to publish your portfolio to download a CV.',
  },
  {
    q: 'Can I update my portfolio from ChatGPT or Claude?',
    text: 'Yes, on the Pro plan. Connect your assistant once, then tell it about a new job, certification or project and it adds it to your portfolio. Every change can be undone, and removals and new links need your approval. It cannot publish your portfolio or change your address.',
  },
  {
    q: 'Can I use my own domain name?',
    text: 'Your portfolio publishes at liveportfolio.site/yourname. Custom domains are not available yet.',
  },
  {
    q: 'Is LivePortfolio a good alternative to Wix?',
    text: 'If you want speed over total design control, yes. Wix gives you a blank canvas to design yourself. LivePortfolio starts you from a finished portfolio written from your CV, built for professionals in any field who need to show their work, not for general websites.',
  },
  {
    q: 'LivePortfolio vs Canva: which is better for a portfolio?',
    text: 'Canva is a design tool: many people export a portfolio from it as a PDF, and it can also publish simple websites you design yourself. LivePortfolio writes the portfolio from your CV, gives it its own link in a consistent layout, and on Pro shows you who is viewing it.',
  },
  {
    q: 'Is LivePortfolio better than just using a LinkedIn profile?',
    text: 'They do different jobs. LinkedIn is where people find you. LivePortfolio is what you show them once they do, whether they are a recruiter, a client, your manager or a selection panel. It is your own page at your own address, and on Pro it shows which countries your visitors come from and what brought them.',
  },
  {
    q: 'Does LivePortfolio work for professionals in Nigeria?',
    text: 'Yes. Basic is ₦15,000 for 12 months (about $10, charged in Naira), and you pay through Paystack. Your portfolio works for local and international audiences alike.',
    node: <>Yes. Plans are priced in Naira (<LocalisedPrice ngn="₦15,000 for 12 months for Basic" usd="$10" />), and you pay through Paystack. Your portfolio works for local and international audiences alike.</>,
  },
]

export const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.text } })),
}
