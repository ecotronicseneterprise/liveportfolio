// THE one place that says what LivePortfolio is. Every page, meta tag, JSON-LD block, OG image, e-mail, llms.txt and the MCP
// server description reads from here, so the message cannot drift between pages again. Change the words here, nowhere else.
//
// The idea (owner, December 2026): LivePortfolio isn't just a tool for building a portfolio. It's a way to show people what you do,
// what you've achieved and what you're capable of, without having to explain everything from scratch. A professional portfolio
// created for you from what you already have (your CV or a few answers), for anyone without one. Job hunting is one use, not the identity.
// Every claim below is true in the code: see docs/positioning-rewrite-plan.md for the proof of each.

export const BRAND = 'LivePortfolio'
export const SITE_URL = 'https://liveportfolio.site'

/** The headline. A moment every visitor has lived through. */
export const TAGLINE = 'When someone asks what you do, send them one link.'

/** One line: what it is, for whom, and what makes it different (created for you from what you already have). */
export const VALUE = 'Bring your work, experience and achievements together in one professional page, created for you from your CV or a few answers.'

/** The idea in full, for llms.txt, JSON-LD and the about text. */
export const LONG_DESCRIPTION =
  'LivePortfolio is a way to show people what you do, what you have achieved and what you are capable of, without having to explain everything from scratch. ' +
  'Upload your CV or answer a few questions, and LivePortfolio puts your work, experience, skills and achievements together into a professional portfolio page you can edit, preview and share as one link. ' +
  'It is for anyone without a portfolio: people looking for their next opportunity, freelancers and consultants finding clients, employees growing in their careers, graduates, creatives and business owners. ' +
  'Building and previewing is free; you pay only when you publish.'

/** Meta description: 155 characters or fewer (tests/positioning.test.ts checks it). */
export const META_DESCRIPTION = 'Show people what you do and what you have achieved, in one link. Created for you from your CV or a few answers. Free to build; pay only to publish.'

/** The <title> of the homepage and the default for every other page. */
export const META_TITLE = `${BRAND}: show what you do, in one link`

export const AUDIENCE = 'Anyone without a portfolio: people looking for work, freelancers, consultants, employees, graduates, creatives and business owners'

export const CTA = 'Create My Free Portfolio →'
export const CTA_SHORT = 'Create my free portfolio'
/** Under the hero CTA. "No credit card": sign-up never asks for one; Paystack only appears at checkout. */
export const CTA_NOTE = 'Free to build and preview. No credit card needed. Pay only when you publish.'

export const USE_CASES_TITLE = 'One page. Many reasons to share it.'
export const USE_CASES_LEDE = "Whether you're looking for your next opportunity, finding clients or building your professional reputation, make it easy for people to see what you can do."
export const USE_CASES = [
  { id: 'job', title: 'Looking for your next opportunity?', body: "Bring your experience, skills and projects together so potential employers can see more than what's on your CV." },
  { id: 'clients', title: 'Finding clients?', body: "Show prospective clients what you do, the work you've delivered and the value you can bring." },
  { id: 'role', title: 'Growing in your career?', body: "Keep your achievements, projects and experience in one place. Share them when you're pursuing a promotion or taking on new responsibilities." },
  { id: 'create', title: 'Showing what you create?', body: 'Bring your designs, writing, research, photography, products and other work together in one place.' },
] as const

export const STEPS_TITLE = "Creating your portfolio doesn't have to be difficult."
export const STEPS_LEDE = "You don't need to know how to design or build a website. Start with the information you already have."
export const STEPS = [
  { n: '01', title: 'Start with what you have', body: 'Upload your CV or answer a few questions about yourself, your experience and your work.' },
  { n: '02', title: 'Get your portfolio ready', body: "LivePortfolio helps turn your information into a clear, professional portfolio. Review it, make changes and add anything you'd like people to see." },
  { n: '03', title: 'Choose a look and share it', body: "Choose a design, preview your portfolio and publish it at your own LivePortfolio address when you're ready." },
] as const
export const STEPS_NOTE = 'No coding. No design skills. No need to start from a blank page.'

export const UPDATE_TITLE = 'Your work changes. Your portfolio should too.'
export const UPDATE_BODY = 'Add new projects, update your experience, include new skills and achievements, and keep your portfolio current.'
/** True: the address cannot change after the first publish (app/api/account/slug). */
export const UPDATE_LINK = "Your link stays the same, so you don't have to keep sending people new documents whenever something changes."
/** Pro: lib/plans.ts FEATURES 'mcp'. */
export const UPDATE_PRO = 'With Pro, you can also connect ChatGPT or Claude and update your portfolio by chatting with your assistant.'

export const PRICING_TITLE = 'Simple, honest pricing'
export const PRICING_LEDE = "Build, edit and preview your portfolio for free. Choose a plan when you're ready to publish."

export const FINAL_TITLE = 'Give people one place to see what you do.'
export const FINAL_BODY = 'Bring your work and experience together, create your portfolio and share it whenever you need to introduce yourself.'
export const FINAL_NOTE = 'Start for free. No credit card needed.'

/** What people send with their link (components/ShareLinks.tsx). Echoes the headline. */
export const SHARE_LINE = "Here's what I do, in one link:"

/** Phrases that put the product in a box it has outgrown. tests/positioning.test.ts fails the build if they appear outside the allowlist. */
export const BANNED_PHRASES = ['for job seekers', 'hireable', 'fastest way', 'serious applicants', 'ai portfolio builder', 'portfolio generator', 'for tech talent', 'for tech professionals'] as const

/**
 * Search terms people type into Google. They stay banned as a description of LivePortfolio (homepage, headline, product copy, e-mails,
 * llms.txt), but the SEO landing pages exist to rank for them, so those pages and their metadata may use them.
 */
export const SEO_SEARCH_TERMS = ['ai portfolio builder', 'portfolio generator'] as const
export const SEO_LANDING_PAGES = ['portfolio-builder', 'cv-to-portfolio', 'free-portfolio-website', 'what-is-a-portfolio'] as const
