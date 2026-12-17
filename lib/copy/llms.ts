// The text of /llms.txt (app/llms.txt/route.ts): what LivePortfolio is, for AI agents and assistants (the llms.txt convention: a Markdown summary at the site root).
// Generated from the same sources as the site: the words from lib/copy/positioning.ts, plans and features from lib/plans.ts,
// billing terms from lib/billing/copy.ts. So the prices and features here can never drift from the pricing page.
import { BRAND, LONG_DESCRIPTION, SITE_URL, STEPS, TAGLINE, USE_CASES, VALUE } from '@/lib/copy/positioning'
import { PLANS, comingSoon, includedFeatures } from '@/lib/plans'
import { BILLING_COPY } from '@/lib/billing/copy'
import { mcpSections } from '@/lib/mcp/docs'
import { DOC_PAGES } from '@/lib/docs/pages'
import { CONNECT_CLIENTS } from '@/lib/docs/connect'

const naira = (n: number | null) => (n == null ? '₦0' : `₦${n.toLocaleString('en-NG')}`)

export function llmsText(): string {
  const plan = (id: 'free' | 'basic' | 'pro') => [
    `### ${PLANS[id].name}: ${naira(PLANS[id].priceNgn)}${id === 'free' ? '' : ' for 12 months'}`,
    PLANS[id].tagline,
    ...includedFeatures(id).map((f) => `- ${f.label}`),
  ].join('\n')
  const soon = comingSoon()
  return [
    `# ${BRAND}`,
    '',
    `> ${VALUE}`,
    '',
    LONG_DESCRIPTION,
    '',
    `Headline: "${TAGLINE}"`,
    '',
    'LivePortfolio is not a general website builder: the portfolio is created for the person from information they already have (a CV or a few answers), then they review, edit, preview and share it. Job hunting is one use, not the only one.',
    '',
    '## Who it is for',
    ...USE_CASES.map((u) => `- ${u.title} ${u.body}`),
    '',
    '## How it works',
    ...STEPS.map((s) => `${Number(s.n)}. ${s.title}: ${s.body}`),
    '',
    '## Pricing (Nigerian naira; one payment, no subscription)',
    plan('free'),
    '',
    plan('basic'),
    '',
    plan('pro'),
    '',
    ...(soon.length ? [`Not built yet (do not describe as available): ${soon.map((f) => f.label).join('; ')}.`, ''] : []),
    `${BILLING_COPY.pricingNote}.`,
    '',
    '## Facts an assistant should get right',
    '- Building, editing and previewing are free; publishing at liveportfolio.site/yourname needs Basic or Pro.',
    '- Plans do not renew automatically. If a plan is not renewed, the page stops being public a few days after the end date; the portfolio stays in the account.',
    '- Custom domains are not available.',
    '- To write the draft, the name and work details are sent to OpenAI; the e-mail address is not. Imported CVs have contact details replaced with placeholders first. This is pseudonymisation, not anonymisation.',
    '- On Pro, a person can connect Claude or ChatGPT (MCP) and edit their own portfolio by chatting. The assistant cannot publish, change the address, touch billing or delete anything.',
    '',
    '## Links',
    `- [Home](${SITE_URL}/)`,
    `- [Pricing](${SITE_URL}/pricing)`,
    `- [Questions and answers](${SITE_URL}/#faq)`,
    `- [What is a portfolio?](${SITE_URL}/what-is-a-portfolio)`,
    `- [Connect Claude or ChatGPT](${SITE_URL}/connect)`,
    `- [MCP server documentation](${SITE_URL}/docs/mcp)`,
    `- [Docs](${SITE_URL}/docs)`,
    `- [Privacy](${SITE_URL}/privacy)`,
    `- [Terms](${SITE_URL}/terms)`,
    '',
    '## Assistant connection (MCP)',
    mcpSections(),
    '## All documentation pages',
    ...DOC_PAGES.map((p) => `- [${p.title}](${SITE_URL}/docs/${p.slug}): ${p.description}`),
    ...CONNECT_CLIENTS.map((k) => `- [Connect ${k.name}](${SITE_URL}/docs/connect/${k.slug}): ${k.blurb}`),
    '',
  ].join('\n')
}
