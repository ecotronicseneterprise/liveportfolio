# Founding members, testimonials, funnel events and the daily report: plan

Status: **PLAN for approval. Nothing is built, no SQL has been run, nothing is committed.** Written 2026-12-17 for the owner.
Inputs: the owner's research brief (pasted 2026-12-17), the owner's live data (46 real people: 12 no portfolio, 5 empty, 22 built but
not published, 7 published, 2 confirmed payers), and the code as it is on `main` (`d857606`).

Decisions already approved by the owner:
- Founding Pro = **3 months, starting when the person publishes**. Capped at **20**. Personal link, **expires 21 days** after sending.
- Basic payers get the same Pro; when it ends they are back on Basic until their paid 12 months end.
- Analytics = **our own server-side events table**. No PostHog.
- Pricing source of truth = production: **₦15,000 Basic, ₦45,000 Pro, one payment for 12 months**.
- Everything is **self-serve**: no calls.

---

## 0. What the code check found (this changes the design)

1. **The existing invite system cannot be used.**
   - `/invite/{token}` only works for brand-new accounts: the token is applied in `AddressStep` when the profile row is first created.
   - `free_pro` sets `users.plan = 'pro'` and `published_at` at once, with no end date. The nightly expiry job deliberately never touches it, so it is Pro **forever**.
   - It also marks someone published who may have no portfolio.
   - Sources: [app/api/admin/invite/consume/route.ts](../app/api/admin/invite/consume/route.ts), [lib/onboarding/attribution.ts](../lib/onboarding/attribution.ts).
2. **The cohort link cannot be used either.**
   - It is also new-accounts-only and skips anyone who already pays.
   - Its 6 months is fixed in code.
   - It starts the cohort e-mail sequence, which says "6 months free".
   - Source: [app/api/bootcamp/redeem/route.ts](../app/api/bootcamp/redeem/route.ts).
3. **The plan model has no place for "Pro for a while on top of a paid Basic".**
   - Paid plans live in `subscriptions`. Grants live only in `users.plan` plus `users.plan_expires_at`.
   - `getUserPlan()` reads the subscription first, so a Basic payer given Pro this way would get the Basic entitlements in the dashboard, billing, CV and assistant connection.
   - The public page reads `users.plan` directly and would show Pro there.
   - The expiry job skips anyone with a paid subscription, so their `users.plan` would stay `'pro'` after the grant ended.
   - This needs a proper grants table and a single rule for the "effective plan" (section 2).
4. **"Live" means `users.plan <> 'unpublished'`.** That is what the public page checks ([app/portfolio/[slug]/page.tsx](../app/portfolio/%5Bslug%5D/page.tsx)). `published_at` is only a timestamp. There is no "publish" action today except payment.
5. **`health_score` is the deterministic completeness checklist** in [lib/portfolio/derive.ts](../lib/portfolio/derive.ts), not a percentage:

   | Item | Points |
   |---|---|
   | Photo | 10 |
   | GitHub | 10 |
   | LinkedIn | 10 |
   | 3+ projects | 20 |
   | Project outcomes with numbers | up to 15 |
   | About over 100 words | 10 |
   | 5+ skills | 10 |
   | Any experience | 15 |

   A non-developer without GitHub tops out at 90. Someone with no photo, GitHub or LinkedIn tops out at 70. E-mails must not say "40% complete". They can say "your portfolio scores 40/100 on our checklist; the next steps are X and Y", with X and Y taken from the missing items.
6. **USD is not charged anywhere.** [lib/billing/prices.ts](../lib/billing/prices.ts) is naira only. [docs/upgrade.md](upgrade.md) is an unbuilt proposal. Outside Nigeria the dollar figure is a labelled estimate only.
7. **The daily report already exists.**
   - `/api/cron/health` runs at 06:00 UTC (in `vercel.json`) and e-mails the owner signups, revenue, published, payments and the unpublished list.
   - It counts every non-`unpublished` account as "Published (paying)", which mixes free grants with payers.
   - It includes demo, owner and disposable accounts.
   - We extend it rather than build a new one.
8. **The reassurance line exists.** `BILLING_COPY.modalFooter` ("One payment for 12 months · No automatic renewal · 7-day refund guarantee") shows in the checkout modal. It only needs adding next to the Publish buttons.
9. **"Email me a code" sign-in is built but switched off.** It shows only when `email` is in `NEXT_PUBLIC_SOCIAL_PROVIDERS`, which is currently `google`. Founding members who forgot their password need it, or a password reset.

---

## 1. What the person experiences

1. They get a short personal e-mail from Clifford with one link: `liveportfolio.site/founding/<token>`.
2. The link opens a page with:
   - their offer: "Founding member: publish free, with Pro for 3 months (worth ₦45,000)";
   - what Pro includes, read from `lib/plans.ts`;
   - honest spots left ("14 of 20 left");
   - what happens after 3 months, in plain words: the page goes private and nothing is deleted. A Basic payer goes back to Basic. Keeping it live costs ₦15,000 for 12 months.
3. **Sign in to claim** (password, Google, or an e-mailed code).
   - Signed in with a different e-mail than the invite: "This invite is for another address", with a sign-out link.
   - The e-mail match ignores upper and lower case.
4. On claim, the invite is attached to their account **in the database**, not in the browser, so it works on any device.
   - No portfolio yet: they go straight to "Upload your CV", then the normal steps.
   - Otherwise: the dashboard.
5. The dashboard shows a banner with **Publish free** (founding member).
   - The person's spot is taken when they publish, not when they click the link. That keeps the cap for people who actually go live.
   - If all 20 are gone: "All founding spots are taken", plus the normal Publish options.
6. After publishing, one screen in three steps, each skippable:
   1. **Your page is live**: View live, Copy link.
   2. **Three questions**:
      - How would you feel if you could no longer use LivePortfolio? (very / somewhat / not disappointed)
      - What are you using it for, and when do you need it by?
      - One sentence we may show publicly, with a consent checkbox, the name and role to show, and the line "You received Pro free in exchange for honest feedback; please say what you really think."
   3. **Share**:
      - pre-filled LinkedIn, X and WhatsApp posts with their own link, tagged so visits are counted;
      - **3 invite links** for friends;
      - the badge setting.
7. **Badge:** Pro normally removes the badge. Founding members get "Founding member · Built with LivePortfolio", on by default with an off switch.
8. **Reminders before the end:** 14 days, 3 days and the day it ends. Each says exactly what changes and the price to keep it live, with no countdown tricks. They are sent by the existing daily drip job, deduplicated through `sent_flows`.

---

## 2. Data and plan rules (one migration, RLS on and grants revoked in the same file, rollback file next to it)

New tables in `supabase/migrations/2026121X_founding.sql`. Each one gets `enable row level security` and `revoke all ... from anon, authenticated` (CLAUDE.md rule 4b). Server routes use the service role.

| Table | Columns (short) | Purpose |
|---|---|---|
| `plan_grants` | `user_id`, `plan` (basic/pro), `source` (e.g. `founding-2026-12`), `starts_at`, `expires_at`, `revoked_at`, `created_at` | Time-boxed free plans. Answers "who has free Pro, why, until when". The name matches the draft in `final-steps-plan.md` P8 |
| `offer_invites` | `offer_key`, `token_hash` (SHA-256; the raw token is only in the e-mail), `recipient_email` (lower-cased), `inviter_user_id` (for friend links), `user_id`, `expires_at`, `claimed_at`, `granted_at` | Personal and friend links |
| `feedback_responses` | `user_id`, `offer_key`, `disappointment`, `use_case`, `needed_by`, `testimonial`, `public_consent`, `consent_text_version`, `display_name`, `display_role`, `approved_at`, `created_at` | Survey answers and testimonials |
| `product_events` | `user_id`, `name` (checked against a fixed list), `props` (small JSON, allow-listed keys only), `created_at` | Funnel events (section 4) |
| `users.founding_badge` | boolean, default true | Badge choice |

**The cap** is enforced in one Postgres function, `grant_offer(user, offer_key, plan, days, cap)`. It takes a transaction lock, counts that offer's grants, inserts the grant and marks the invite. Two people publishing in the same second cannot both take spot 20.

**The effective plan, one rule used everywhere**: the higher of
- an active paid subscription,
- an active `plan_grants` row,
- a running cohort plan (`users.plan_expires_at` in the future).

When none applies, a legacy `users.plan` is kept as today, so old invite and legacy accounts do not change.
- `getUserPlan()` uses this rule.
- A new `syncPlanCache(userId)` writes the result into `users.plan`, the cache the public page reads.
- `syncPlanCache` is called after a founding grant, after a payment (`applyEntitlement` must stop writing a lower plan over an active Pro grant), after a refund, and from the nightly `expire-plans` job for grants that have ended.
- Tests cover: Basic payer plus Pro grant, grant ends, payer refunds during a grant, cohort plus grant, and a free person whose grant ends.

**Who is eligible:** people whose effective plan is Free or Basic. Accounts already on legacy permanent Pro are skipped; there is nothing to give them.

---

## 3. Routes and screens

| Piece | Where |
|---|---|
| `GET /founding/[token]` | Server page: checks the invite, shows the offer and spots left; sign-in returns here |
| `POST /api/founding/reserve` | Signed in; e-mail must match; attaches the invite to the account |
| `POST /api/founding/publish` | Signed in, has a reservation, portfolio has content (name, role and at least one section). Runs `grant_offer`, sets `published_at`, refreshes the public page, logs `claim_publish` |
| `POST /api/feedback` | Stores the three answers; the testimonial is never public without `public_consent` **and** your approval |
| `POST /api/founding/invites` | Creates the person's 3 friend links (once) |
| Admin: `POST /api/admin/founding/invites` | Builds the invite list for the segments, **dry run by default**: returns every e-mail rendered for review. Sends only with `send: true`. Skips unsubscribed, demo, owner and disposable accounts. Protected by `CRON_SECRET` |
| Admin: approve testimonial | A link in the daily report opens a confirm page with a button (a plain link would be "clicked" by e-mail scanners) |
| Landing section | "What founding members say", shown only once 3 or more are approved; first name, role, and the gift disclosure under each |
| Dashboard banner, post-publish screen, badge switch | `components/dashboard/*` |
| Reassurance line next to Publish | Reuse `BILLING_COPY.modalFooter` |

**The e-mails** are generated from data, never invented. Per person:
- first name from `portfolios.content->>'name'`;
- checklist score and the top two missing items from `calculateHealthScore`'s rules;
- the AI career score only where one exists (published Pro accounts).

Three templates, one per segment: published (thank you, testimonial and share; payers also get the Pro), built-not-published, and empty-or-none. Plain text, from Clifford, with an unsubscribe link.

**Friend links:** what the friend gets is your decision (section 8). The friend's free plan also starts at publish, under its own cap, so it never eats the 20.

---

## 4. Funnel events (own table, server-side)

| Event | Fired in |
|---|---|
| `account_created` | `/api/account/profile` (the profile row is created) |
| `cv_upload` (ok / failed + reason code) | `/api/parse-cv`, `/api/import` |
| `generate` (ok / fallback / failed) | `/api/generate` |
| `edit` (at most once a day per person) | `/api/update` |
| `paywall_view`, `publish_click`, `share_click` | Browser → `POST /api/events` (signed in, names allow-listed, rate-limited) |
| `pay_start` | `/api/checkout` |
| `pay_success` | `grantIntent` (server, deduplicated by reference) |
| `claim_reserve`, `claim_publish` | Founding routes |
| `feedback_submitted` | `/api/feedback` |

Rules:
- Never CV text, contact details or portfolio text in events. Only names, a reason code, a plan, and a template id.
- Signed-in people only. Anonymous landing visits stay with GA4, behind consent.
- No consent banner is needed: the data is first-party, for running the service, with no third party. One line still goes in the privacy policy ("we record which steps of the service you use, to improve it"), added to [legal-review.md](legal-review.md).
- Not in this plan: correcting the GA `begin_checkout` value found in [user-journey-conversion-audit.md](user-journey-conversion-audit.md) §6.

---

## 5. Daily report (extend `/api/cron/health`)

1. **Real-people filter** in one place (`lib/admin/real-users.ts`): demo accounts, your own addresses and disposable domains are excluded from every number.
2. **Published** split into paid / free grant / cohort, replacing "Published (paying)".
3. **Funnel** for the last day and last 7 days, from `product_events`: accounts → CV → generated → paywall seen → publish click → paid or claimed → shared.
4. **Founding:** e-mails sent, links opened, reserved, published (x of 20), feedback received, grants ending in the next 14 days.
5. **Testimonials waiting for approval**, each with an approve button link.
6. Payments and revenue as today.

---

## 6. Smaller items in the same release

- **Disposable e-mail domains.**
  - A Supabase "before user created" auth hook (SQL function) rejects addresses whose domain is in a `blocked_email_domains` table, seeded with the 10 domains seen in the data.
  - The sign-up form shows a friendly message.
  - The hook must be switched on by you in the Supabase dashboard.
  - It cannot be done in our API alone, because the account is created in the browser.
  - A list never catches everything; Turnstile stays.
- **Reassurance line** next to every Publish and Upgrade button (copy from `lib/billing/copy.ts`).
- **Outdated docs.**
  - A banner on [growth-guide.md](growth-guide.md), [lauch.md](lauch.md), [GO_LIVE_PLAYBOOK.md](GO_LIVE_PLAYBOOK.md), [LivePortfolio_Master_Strategy.md](LivePortfolio_Master_Strategy.md), [prd.md](prd.md), [upgrade.md](upgrade.md) and [AUDIT_LIVEPORTFOLIO.md](../AUDIT_LIVEPORTFOLIO.md): "Prices and positioning here are outdated. Source of truth: `lib/plans.ts` and `lib/billing/prices.ts`."
  - Fix the stale pricing table in CLAUDE.md.
- **Legacy invite consume** (permanent Pro): give it an end date through `plan_grants`, or switch it off. It is used for affiliate invites (Esther), so this is your call (section 8).

---

## 7. Order, effort, how you check it

| Step | What | Rough effort |
|---|---|---|
| 1 | Migration + `grant_offer` + effective-plan rule + `syncPlanCache` + tests | 1.5 days |
| 2 | Founding page, reserve, publish, banner, post-publish screen, badge | 2 days |
| 3 | Feedback, testimonials, approval, landing section | 1 day |
| 4 | Events table and the 12 events | 1 day |
| 5 | Daily report changes | 0.5 day |
| 6 | Admin invite builder (dry run) and the three e-mail templates | 0.5 day |
| 7 | Reminders before the end, disposable hook, copy line, doc banners | 1 day |

`npm run verify` must pass. Browser checks at 375px. A throwaway account on production runs the full path:
link → sign in → publish free → feedback → share → fast-forward expiry → reminders → back to Free or Basic.

Rollback: the migration has a rollback file. Every new route is new code, so reverting the commit removes it. The effective-plan change is the only edit to existing billing logic; it gets its own commit and its own tests.

**What you do:**
- run the migration;
- switch on the auth hook;
- decide on "Email me a code";
- review the dry-run e-mails, then send.

---

## 8. Decisions needed from you

1. **When a spot is taken:** at publish (recommended: the cap rewards people who go live) or at claim?
2. **Friend links:** what does a friend get, and is there a cap? Recommendation: Pro for 1 month starting at publish, 3 links per founder, its own cap of 60.
3. **"Email me a code" sign-in:** switch it on, by adding `email` to `NEXT_PUBLIC_SOCIAL_PROVIDERS` and redeploying? Recommended, so people who forgot their password can still claim.
4. **Founding badge:** on by default with an off switch (recommended), or off by default?
5. **Who sends the 46 e-mails:** the app through Resend from the dry-run list (recommended: invites must be created in the database anyway), or Duet?
6. **Testimonials:** your approval before anything appears on the landing page? Recommended yes.
7. **Legacy `free_pro` invites:** give them an end date (which length?) or switch them off?
8. **E-mail headline:** lead with "Publish free" (recommended: it is where the 22 stopped), always followed by "Pro for 3 months, then ₦15,000 a year to keep it live".

## 9. What this offer can and cannot tell you

It tests whether a warm group publishes when publishing costs nothing and they are asked personally. It does **not** on its own prove that "free publishing with a badge, pay for Pro" is the right model for new sign-ups, because a personal e-mail and free Pro are also in play.

If many of the 22 publish, the next experiment is the model itself: new sign-ups can publish free with the badge, and the funnel events measure who later buys Pro. Run that against the same events, not on opinion.
