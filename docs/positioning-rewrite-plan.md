# Site-wide positioning rewrite: plan (December 2026)

Status: **plan only, waiting for the owner's approval. No code yet.**
Branch: `dev`, one squashed commit per numbered item, no feature flags. Same rules as before: the existing theme, full-width desktop, mobile first, uncluttered, and no claim that the code can't prove.

## The positioning (what every page has to say)

> LivePortfolio isn't just a tool for building a portfolio. It's a way to show people what you do, what you've achieved and what you're capable of, without having to explain everything from scratch.

- What sets it apart: **a professional portfolio created for you from what you already have** (your CV, or a few answers). It must not read like a generic website builder.
- Who it's for: anyone without a portfolio. Job hunting is one use, not the identity.
- Headline (Variant A): **"When someone asks what you do, send them one link."**

## What the code shows today (checked 2026-12-17)

| Fact | Where | What it means for the plan |
|---|---|---|
| There is no `/pricing` page | `app/` has no `pricing/` folder | Item 3 creates one |
| There is no `llms.txt` | `public/` and `app/` have none; `middleware.ts:90` already reserves the name | Item 6 creates it |
| Pricing bullets already come from `lib/plans.ts` `FEATURES` | `components/PricingSection.tsx` | Keep that. Rename "templates" to "designs" in `plans.ts` once, and checkout picks it up too |
| Basic has no feature "Keep your professional page available to share" | `lib/plans.ts` | That brief line is dropped (it isn't a feature) |
| Sign-up never asks for a card; Paystack only appears at checkout | `components/onboarding/*`, `app/api/checkout` | "No credit card needed" is true and can be used |
| Pro: 10 designs, no badge, analytics, QR, weekly insights, Word CV, editing from Claude or ChatGPT | `lib/plans.ts` lines 39–46 | All true. The built-in assistant and GitHub sync are `soon` and stay off the page |
| The address cannot change after the first publish | `app/api/account/slug` | "Your link stays the same" is true |
| 19 OG images (root, Twitter, 15 blog posts, `what-is-a-portfolio`, portfolio pages) | `app/**/opengraph-image.tsx` | Item 5 updates the root, Twitter and SEO-page images. Blog images keep their article titles |
| CLAUDE.md still says "Positioning: The fastest way to look hireable online" | `CLAUDE.md` Business Context | Item 9 changes it, with your OK (it's the project's instructions) |

Search hits for the words you listed (app, components, lib, messages, public, README):
"job seeker" 18 · "hireable" 1 · "applicant" 6 · "for tech" 9 · "fastest" 3 · "in minutes" 26 · "seconds" 22.
The final report will list each hit as changed or kept, with the reason. Rules I propose:
- **Change:** anything that describes the product (meta, hero, pricing, FAQ, CTAs, e-mails, dashboard).
- **Keep:** blog article bodies whose topic really is jobs (for example `remote-jobs-for-nigerians`, `cv-vs-portfolio-nigeria`). Their search traffic depends on the topic. Only their intro line, footer and CTA get the new positioning.
- **Keep:** technical uses ("seconds" in timeouts, `lib/cv/model.ts` "applicant").
- **Change** "in minutes" wherever it is a speed promise we have never measured. Keep it only where it describes a step the code really times.

## Items (in commit order)

### 1. One source of truth: `lib/copy/positioning.ts`
Exports: `TAGLINE` (the H1), `VALUE` (one line), `META_DESCRIPTION` (155 characters or fewer, checked by a test), `LONG_DESCRIPTION`, `USE_CASES` (4: opportunity, clients, career, create), `STEPS` (3), `FINAL_CTA`, and `SHARE_LINE`.
Every page, meta tag, JSON-LD block, OG image, e-mail and `llms.txt` imports from it. `messages/en.json` keeps the UI strings, but the landing keys that state the positioning move here.
**Test:** a repo-wide test fails if a banned phrase ("job seeker", "hireable", "fastest way", "serious applicants", "AI portfolio builder", "portfolio generator") appears outside an allowlist (the blog bodies above).

### 2. Homepage
Copy from the brief, word for word, except these changes (flagged):
- **Hero.** H1: "When someone asks what you do, send them one link."
  Sub (one sentence): "Bring your work, experience and achievements together in one professional page, created for you from your CV or a few answers."
  CTA: "Create My Free Portfolio →".
  Under the CTA: "Free to build and preview. No credit card needed. Pay only when you publish." (The card claim is verified above.)
- **"One page. Many reasons to share it."** The current 5 cards become the brief's 4. The Canva statistic stays on the first card only.
  - Study, scholarship or visa: dropped from the cards (it stays in the FAQ answer to "Is it only for jobs?").
  - Speaking: dropped from the cards too.
- **"Creating your portfolio doesn't have to be difficult."** 3 steps, a CTA, and "No coding. No design skills. No need to start from a blank page." This replaces the current How it works section.
- **"Your work changes. Your portfolio should too."** This takes over the current Features section, so nothing is said twice:
  - The analytics and score cards become two short lines under it.
  - The ChatGPT/Claude line keeps its "How it works" link.
  - The testimonial slot sits beside this section and stays hidden until a quote is approved.
- **Kept from batch 1:** the "Sample · invented person" label, the link to a real portfolio, and the testimonial rules.
- **Final CTA:** "Give people one place to see what you do." with the brief's line, the CTA, and "Start for free. No credit card needed."
- **Measurement:** each CTA link carries `?src=hero|steps|final|pricing`, and `account_created` stores it in `source`. That answers "which part of the page brings sign-ups" without a tracking tool.

### 3. Pricing (homepage section + new `/pricing` page)
- Heading: "Simple, honest pricing". Lede: "Build, edit and preview your portfolio for free. Choose a plan when you're ready to publish."
- One-line descriptions, stored as the `tagline` field in `lib/plans.ts`:
  - Free: "For anyone who wants to create and preview a portfolio."
  - Basic: "For a professional portfolio you can publish and share."
  - Pro: "For more ways to showcase, manage and understand your professional presence."
- Bullets stay generated from `FEATURES`. "Everything in Free" and "Everything in Basic" are shown as the first line instead of repeating rows.
- Line kept: "One payment for 12 months. No automatic renewal. 7-day refund guarantee." It comes from `BILLING_COPY`, not typed again.
- `/pricing` reuses `PricingSection`, has its own metadata, and is added to the sitemap.

### 4. FAQ
The brief's 7 questions are merged into the current 18, and duplicates are removed. Answers that are already proven stay as they are: the score, what goes to OpenAI, refunds, after 12 months.
One change to the brief: "Can I share it on LinkedIn and WhatsApp?" adds "once it is published", because before that the link isn't public.
One list still feeds both the page and the FAQPage JSON-LD.

### 5. Metadata, structured data and OG images
- **Text:** `<title>`, description, OG and Twitter text from `positioning.ts` on:
  - the root layout and the homepage;
  - `/pricing`;
  - `/cv-to-portfolio`, `/portfolio-builder`, `/free-portfolio-website`, `/what-is-a-portfolio`;
  - the blog index;
  - the shared blog footer and CTA;
  - `/bootcamp/[code]`.
- **JSON-LD:** the Organization and SoftwareApplication descriptions, with `audienceType` "Professionals, freelancers, graduates, creatives and business owners".
- **OG images:** `app/opengraph-image.tsx` and `twitter-image.tsx` show the new H1. Blog images keep their titles.

### 6. AI agents: `llms.txt` and the MCP server
- `app/llms.txt/route.ts` is generated from `positioning.ts` and `lib/plans.ts`, so the prices and features in it can't drift. It covers what LivePortfolio is, who it's for, how it works, pricing, and links (home, pricing, FAQ, connect, privacy, terms).
- The MCP server name and description (`lib/mcp`, `app/.well-known/mcp`) and the copy on `/connect`, `/docs/connect` and `/docs/mcp` are aligned with the same one-line value.

### 7. In-app screens
- Sign-up and account step lede.
- Import step (already "Upload your CV, or answer a few questions").
- Empty dashboard.
- Publish screen and preview "you're live" text.
- Share line: "Everything I've done, in one link:" becomes `SHARE_LINE`, proposed as **"Here's what I do, in one link:"**.
- Fix the one "hireable" hit and the one "fastest" hit in `app/dashboard/page.tsx`.

### 8. E-mails
`lib/email.ts` (3 "for tech" hits, 1 "in minutes" hit), `lib/email-drip.ts`, the welcome e-mail and the cohort e-mails: subject lines and openings aligned with the new positioning, and no job-only framing.
The 30-day renewal e-mail: checked in this batch. Its copy had already been corrected (it says the plan ends and does not renew automatically); a test now pins it (`tests/renewal-email.test.ts`).

### 9. Docs
README intro, the summary paragraph in `docs/LIVE-STATUS.md`, and the CLAUDE.md lines below (only with your OK):
- the Business Context positioning line;
- the stale "Pricing" table ($9 / $19);
- "Never say" (keep the list and add "hireable").

### 10. Verify
- `npm run verify`.
- Screenshots at 375 px and 1440 px of: home, `/pricing`, `/cv-to-portfolio`, and the empty dashboard state.
- A table of every homepage claim with the file or function that proves it.
- The search-hit report (changed or kept, and why).

## Separate items you sent (not part of the rewrite)

**S1. The 10 throwaway domains.** None of them is on the list yet: necub.com, bankours.com, gotypes.com, gmeenramy.com, linuzer.com, jobkeeping.com, epaiy.com, nullbox.asia, 37xiao.com, hopefunder.com. This is a one-line addition to `lib/disposable-email.ts` and a test. It can ship before the rewrite.

**S2. CSV of the free users who built a portfolio but never published, plus a manual grant.**
- **The CSV.** The checklist score is computed in TypeScript (`portfolioIntelligence`), not in SQL, so this is a script: `scripts/export-built-not-live.ts`.
  - It reads with the service role from `.env.local` and applies the same exclusions as the daily report (`loadPopulation`).
  - Columns: first name, e-mail, slug, score, top 2 missing items.
  - It writes the CSV **outside the repo**.
  - It reads production personal data, so you run it, or I run it once you say so.
- **The grant SQL** goes in `docs/` as a dry-run SELECT, an UPDATE and a revert. It copies the cohort path in `app/api/bootcamp/redeem`:
  - `plan` (`pro`), `plan_expires_at = now() + 3 months`, `published_at = coalesce(published_at, now())`;
  - only where `plan = 'unpublished'`.
- **Expiry and revert.**
  - I confirmed in `app/api/cron/expire-plans/route.ts` that the nightly job sets `users.plan = 'unpublished'` once `plan_expires_at` passes. It changes only that column and never deletes content, and it keeps anyone who has paid since.
  - The revert sets `plan = 'unpublished', plan_expires_at = null` for the same IDs, skipping anyone with a payment that still stands.
- **Overlap with P4.** This overlaps P4 (founding members). If you want the founding offer to be this grant, P4's plan will reuse the same SQL.

**S3. Survey option.** The survey's use-case options are job, clients, role, study, speaking, other. To match the new cards, I'd add "Showing what I create" (`create`). Run the migration as it is now. If you approve, a small follow-up migration widens the check constraint.

**Next after this:** the P4 plan (no P4 code yet).

## Decisions I need from you
1. Approve this plan (items 1–10), or mark what to change.
2. `/pricing`: a real page (recommended, for search and links) or a redirect to `/#pricing`.
3. Blog article bodies: keep the job-topic articles as they are, changing only the intro, footer and CTA (recommended), or rewrite them.
4. The share line "Here's what I do, in one link:", or other wording.
5. CLAUDE.md edits in item 9: yes or no.
6. S2: you run the export script, or I run it.
7. S3: add "Showing what I create" to the survey: yes or no.
