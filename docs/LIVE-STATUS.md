# Live status

What LivePortfolio is (the wording every page uses, from `lib/copy/positioning.ts`): a way to show people what you do, what you have achieved and what you are capable of, in one link, without explaining everything from scratch. The portfolio is created for the person from their CV or a few answers; it is for anyone without a portfolio, and job hunting is one use among several. Free to build and preview; Basic (₦15,000) or Pro (₦45,000) to publish, one payment for 12 months.

Built from git and `vercel env ls` (names only; Vercel will not show Sensitive values), not from memory. **Update this file at every merge to `main`.**
Refresh with: `git fetch && git log --oneline --first-parent -5 origin/main && git log --oneline origin/main..origin/dev` and `vercel env ls production --project liveportfolio --scope cliffords-projects-0027534f`, then check `https://liveportfolio.site/api/flags` (its `commit` must equal the merge commit).

Last updated: 2026-11-29, for the Word profile-link normalization fix. The production deployment is triggered by the push; completion of this release must be verified against `/api/flags`'s `commit` and Vercel Ready status. The older inventory below has not been fully re-audited.

## Latest release: Word profile links survive review

- A local check of the owner's Word CV showed that hyperlink extraction succeeded, but GitHub/LinkedIn display text without `https://` was returned first. The strict onboarding URL validator then dropped those values.
- The deterministic selector now returns the already-validated absolute URL. No change to document reading, contact selection priority, PII handling or review validation. Non-profile links remain available to structuring; no new website field is introduced.
- Synthetic regression coverage uses bare-URL Word hyperlink labels and follows the output into the actual onboarding draft sanitizer. The compiled PDF/DOCX tests use bare-URL labels too. The private CV is never committed or sent to AI during local checks.
- Validation: all 1,981 tests, type-check, LLM boundary, production build and traced import checks passed. The original Word file also passed the compiled route locally with mocked AI: exact GitHub/LinkedIn destinations and all three web hyperlink targets were retained.

## Previous release: native importer hardening

- Native PDF.js/Mammoth extraction is the only supported path. The unused Python extraction experiment, service configuration and adapter are removed. No OCR is claimed: image-only files receive an actionable `no_text` error.
- A killable native worker enforces the existing file/page/text limits plus decompression, concurrency and execution limits. The PII/LLM gateway aborts at 20 seconds without automatic retries. Request/stage telemetry contains no CV contents or filenames.
- Phone selection uses `libphonenumber-js` with full validation metadata, Nigerian local/default handling and international calling codes. Line/section context excludes labelled third-party contacts and IDs; tied candidates produce a warning rather than a guessed value. E.164 numbers and original spelling/provenance reach both import APIs. Existing onboarding contact-storage/review behaviour is unchanged; phone is not automatically published.
- The traced-build test now exercises PDF, DOCX and pasted text, contacts, normalization, provenance and no-text/page limits with mocked AI. This caught and fixed missing transitive Word-reader dependencies in the production bundle.
- Validation: 1,980 tests across 85 files, type-check, LLM boundary, production build and expanded traced import checks passed. Signed-in production CV uploads and live AI quality remain for owner verification.
- Production environment names were rechecked with Vercel: no extraction-service configuration is present. `CV_EXTRACTION_ENGINE` may be omitted (defaults to `native`) or explicitly set to `native`; no new credential, service or database migration is required. Other engine values fail explicitly.

## Previous release: compiled CV parser path hotfix

- Fixes a regression in `9a6e172`: Webpack turned the PDF resource `require.resolve()` lookup into a numeric module ID, causing valid PDFs to receive the misleading corrupted/password-protected error. The reader now uses the traced `node_modules/pdfjs-dist` directory directly.
- Reproduced the failure in the compiled API route before the fix. After the fix, both compiled import routes successfully recover embedded profile links from a synthetic PDF; the seven-page guard still rejects before AI. All external requests are mocked in this check.
- Validation: production build, 91 focused tests, type-check, LLM boundary and the new `check:import-build` check passed. `npm run verify` now includes this compiled-handler regression check after building. No environment or database changes. Production upload confirmation remains outstanding.

## Previous release: CV import link extraction

- Recovers wrapped profile URLs and embedded PDF/Word hyperlinks, including labelled GitHub/LinkedIn links, project destinations and mailto addresses. Contact detection remains local; structured content and project links still pass through the existing PII/LLM gateway. No extra AI calls or link fetching.
- PDF imports now use PDF.js instead of the older reader that failed on valid generated files. The worker, standard fonts and character maps are traced into both import routes. Requires Node 22.13+ or 24+; no migration or new environment variable. The six-page, 5 MB and text-length limits are unchanged.
- Validation: all 1,947 tests and type-check pass. Isolated production build and traced-resource checks passed; the subsequent Windows path correction passed parser tests and type-check. Synthetic PDFs cover repeated/concurrent reads, hidden links, encryption, scans and page limits; Word files cover embedded targets and line breaks. Owner confirmation on a real uploaded CV remains outstanding.

## Previous release: eight-digit email verification

- The owner confirmed link verification works and supplied a production email with an eight-digit code. The shared signup/passwordless validator now accepts exactly eight digits, retaining whitespace normalization and leading zeros. Both screens use matching eight-digit labels.
- No Supabase OTP-length change or email-template replacement is needed; `{{ .Token }}` already supplies the project's code. Link verification is unchanged. Test the code route with a fresh email before clicking its link.
- Validation: 104 focused auth/routing tests, 10 isolated Chromium tests, type-check and production build passed. The browser regression enters the full eight-digit code on the real signup verification component and checks the submitted token and onward navigation using synthetic auth; production code verification remains unverified.

## Previous release: signup confirmation and CV headers

- Default Supabase email-link callbacks now initialize the browser auth session and continue, instead of leaving a disabled confirmation button. Custom token-hash links still require an explicit click. Missing/expired links provide recovery and sign-in actions; verification copy supports both codes and links.
- The white-and-blue signup email template includes the Supabase-issued code and a first-party confirmation link. **The owner must install it and configure custom SMTP in Supabase; a Git push does not apply either setting.** Follow [social-signin-setup.md, section 5](social-signin-setup.md#5-email-me-a-code). Keep Confirm email ON. No SQL or new Vercel environment variable is required.
- PDF and Word headers center the name, title and contacts, with compact clickable short addresses. Complete link destinations are preserved; the body remains left-aligned. PDF embedded fonts and `ccmp: false` are unchanged.
- Validation: 115 focused signup/cohort unit tests, 49 CV export tests, 9 isolated Chromium confirmation/email tests, type-check and production build passed. PDF and branded page/email screenshots reviewed. Actual inbox delivery, hosted Supabase settings and post-deploy signup/download checks remain owner-managed and unverified.

## Previous release: CV features on the homepage

- Owner confirmed both PDF and Word downloads work on production on 2026-11-29.
- Homepage pricing lists PDF CV downloads on Free, Basic and Pro, and editable Word CV downloads on Pro. The FAQ explains where to download and that publishing is not required.
- `FEATURES` now drives both advertised formats and server entitlements; checkout inherits the same copy. No price, billing flow, migration or environment change. MCP export remains unbuilt.
- Validation: type-check, 103 focused unit tests and production build passed. The built homepage was checked at 375px and 1440px: PDF appears on all three plans, Word only on Pro, no horizontal overflow, and the opened CV FAQ matches its structured data.

## Previous release: CV downloads visible to published Pro accounts

- "Your CV" now sits in the shared My Portfolio area below the assistant card, outside the plan-specific overview layouts. It is visible for every signed-in account with a saved portfolio, including published Pro accounts.
- PDF remains available to every plan; Word remains Pro-only. No export, billing, migration or environment changes.
- Validation: type-check, production build, 55 focused unit tests and 4 isolated Chromium tests passed, covering plan/publication states and phone/desktop widths. Signed-in production confirmation remains with the owner.

## Previous release: CV export

- Merges `375025b`: authenticated, on-demand PDF downloads for every plan and Word downloads for Pro, built from saved portfolio content without AI or stored export files.
- Dashboard downloads include a contact-details toggle and an omissions report. CV export is not advertised in the pricing feature list pending production verification.
- Validation: `npm run verify` passed (type-check, LLM boundary, 1,924 tests across 83 files, and production build).
- No migration or new environment variable. Signed-in production downloads and deployment completion remain unverified.

## Previous release: header and Account cleanup

- My Portfolio's identity-header action row shows only Refresh. Other tabs retain the plan badge and View live/Publish controls.
- Account omits the generic e-mail refund-guarantee notice. Refund policy, eligibility checks, deadlines, request controls and payment processing are unchanged.
- Validation: type-check and 34 focused header/billing-view tests passed. No migration or environment change; production deployment and signed-in checks remain unverified.

## Previous release: inline portfolio visits

- Referral-source rows show percentages without raw counts. The published-address subtitle is removed from My Portfolio.
- Pro users see a compact latest-visit line under the heading instead of dashboard Realtime pop-ups. The authenticated, ownership/Pro-gated `/api/analytics/latest-visit` endpoint returns only the latest view's country and time, independently of chart periods and intervening clicks.
- Checks every 30 seconds while visible; pauses in background tabs and resumes on return. No visitor-detail access for Free/Basic, no RLS changes, no new environment variables, migrations or billing changes.
- Validation: type-check, 104 focused unit tests and 2 isolated Chromium browser tests passed. Production sign-in verification remains outstanding.

## Previous merge: Pro mobile editor cleanup

- Phones and tablets below 1024px: keep one carousel, swipe/arrows to preview, and tap a small design card to select through the existing auto-save flow.
- Hide the duplicate mobile Preview tab, look-customiser preview and Pro-template buttons, and original/redesigned preview controls. Desktop and Free/Basic editors retain their existing controls.
- Validation: type-check, 20 focused unit tests and 3 isolated Chromium browser tests passed. Browser tests use synthetic content and mocked preview drawings; a signed-in production check is still needed.
- No migration, new environment variable or billing change. Rollback: revert the code change `5a3ff4d`.

## 1. What `main` (Production) contains today (everything below, including section 2 now merged)

1. **Account-first onboarding** (`/create/account` to `/create/generate`) with import from CV (PDF, DOCX), pasted text and a GitHub profile, behind a PII gateway; the model sees e-mail, phone and links as placeholders (`f0d32bc`, `74fece2`, `927b686`).
2. **Plans and entitlements**: Free (edit privately, 3 templates), Basic (publish), Pro (10 templates, analytics, QR, weekly score); template gallery with live preview (`ec5404c`, `6fd46db`).
3. **Original billing** (plan-code checkout through Paystack inline, subscription): webhook with price verification, claim-first idempotency, refunds, retries on database errors (`07f1dd1`, `cb5ad96`). **Never completed a real payment in live mode.**
4. **Security**: RLS closes browser writes to `users` and `portfolios`; `/api/email/welcome` authenticated; Next.js 15.5.28, sharp 0.35.5; image optimizer limited to our storage (`5b7f07f`, `0ff3282`, `269248d`).
5. **Dashboard**: free accounts can edit; avatar and name fixes; **History and undo** (typed operations, `portfolio_revisions`) (`5252847`, `5cbec98`, `d6d515d`).
6. **Onboarding polish**: restyle, project images, template picker, finished accounts land on the dashboard, sign-in for signed-out visitors, project optional (`acea1d4`, `cdd215e`, `f925c5c`, `50418e8`).
7. **LLM**: default `gpt-4o-mini`; `LLM_MODEL` switches model (not set in Production); the e-mail is never sent to OpenAI (`aac8069`).
8. **Privacy**: Google Analytics loads only after an explicit Accept, never on people's portfolios; Meta Pixel removed; privacy policy rewritten to match what is sent; **legal review still required** (`a27d825`).
9. **Operations**: `GET /api/flags` (commit and flag state per deployment) (`f76bcd4`); CI and `npm run verify` (`bcd6ae2`).
10. **Docs**: plans in `docs/` (`final-steps-plan.md`, `payment-redesign.md`, `agent-spike-plan.md`, `mcp-and-roadmap-plan.md`, `legal-review.md`).

Not on `main` and not built: the assistant, MCP, block catalog and new templates (design-lab only), email confirmation, Turnstile and GitHub, LinkedIn and emailed-code sign-in (code exists, switched off; Google sign-in has been on since 2026-11-21), renewal reminders for one-time plans.

## 1b. What the 2026-10-25 release added (merged `dev` into `main`; no SQL, no new required environment variables)

- **Free-user dashboard**: split editor with a live preview, a row of design tiles (Pro designs preview with a lock), and one Publish action.
- **Money**: refund is a *request* (the server checks the 7-day window, e-mails the support address, one request per payment); the owner refunds in Paystack and the existing webhook ends the plan. A refund of an older payment no longer ends a newer plan. Basic owners get "Upgrade to Pro", which opens the plan chooser with Pro only (normal full-price checkout). Checkout and grant code unchanged.
- **Cohort links** (bootcamps, universities): 6 months free through `/bootcamp/<code>`; dashboard countdown, a 12-step e-mail sequence (Flow D), expiry job no longer sets back someone who paid, no-SQL link creation. See [COHORT-ACCESS.md](COHORT-ACCESS.md).
- **`/admin`** (owner only): numbers, sign-ups, revenue, refund requests, cohort links. Access = the signed-in, e-mail-verified account listed in `ADMIN_EMAILS` (optional), otherwise `PAYSTACK_TEST_EMAIL`. No shared password.
- **Templates**: the three free templates (Creative, Minimal, Bold) draw with the block renderer for NEW portfolios; older portfolios and all seven Pro templates render as before. The public page drops non-http(s) links before drawing.
- **Landing page and pricing**: new hero copy, a browser-window sample of the three templates (invented person, own pictures, see [IMAGE-CREDITS.md](IMAGE-CREDITS.md)), equal-size pricing cards with coming-soon items under Pro.
- **Needs in Vercel** (names only): `PAYSTACK_TEST_EMAIL` = the owner's sign-in e-mail (already set); `ADMIN_EMAILS` optional. Needs existing tables `payment_intents` and column `payments.refunded_at` (present).
- **Pro templates**: correctness fixes for all seven (only real certificates shown, metrics and units kept as written, university jobs no longer dropped, headline, about and skills shown) and a redesigned version of each, chosen per portfolio in the dashboard (Design version, preview, Save; History can undo). Existing portfolios keep the original design until their owner saves a new one. The 90+ mobile Lighthouse target is not met (see [pro-template-validation.md](pro-template-validation.md)). New dev-only test tools: Playwright and axe (no effect on the shipped app).
- **Not in this release**: the AI agent.
- **Live tests, in order**: new account to the split dashboard; ₦15,000 Basic; request a refund (check the e-mail); ₦45,000 Pro; a cohort link on a throwaway account (steps in COHORT-ACCESS.md); open `/admin`.

## 2. What the previous release added (merged earlier)

- `27096f5` openai 4.104 to 7.43. `ccc2aed` zod 3.25 to 4.6.7 with the `ops.ts` patch-schema fix. `npm audit --omit=dev`: 0 vulnerabilities.
- `d2e2de2` the webhook logs every ignored or rejected event (`[paystack-webhook] ignored ...`).
- `430f8aa`, `597e31c` the **one-time checkout** (server-owned price, `payment_intents`, verify, return page). It is the ONLY way to buy a plan: no flag, no fallback. If `/api/checkout` or Paystack fails the modal shows a message with the support address. The webhook keeps the plan-code path for the one existing Test 500 subscription and renewals.
- Terms, pricing, landing, FAQ and modal: one payment for 12 months, no automatic renewal, 7-day refund guarantee. Prices in Naira with a labelled dollar estimate. Dashboard "Plan and billing" panel (`GET /api/billing`).
- `7a64288`, `8ac34c5` one public contact address (`ecotronics.nterprise@gmail.com`, `SUPPORT_EMAIL`); admin alerts and affiliate reports still go to the owner's personal address.
- Docs: `docs/payment-redesign.md`, `docs/MERGE-CHECKLIST.md`, this file.

**Not proven:** no payment has ever completed in live mode. Run the first five tests in `docs/MERGE-CHECKLIST.md` section 4 on the live link before giving anyone a payment link.

## 3. Production environment variable NAMES (values are Sensitive and cannot be read here)

| Class | Names | Notes |
|---|---|---|
| **Flags** (feature on/off) | `NEXT_PUBLIC_ONBOARDING_V2`, `NEXT_PUBLIC_IMPORT_ENABLED`, `IMPORT_ENABLED`, `REQUIRE_AUTH_FOR_LLM` | All on and effectively permanent. Remove the flags in a later cleanup, once payments are proven. `NEXT_PUBLIC_*` are baked at build time (redeploy without cache). |
| **Secrets** | `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `PAYSTACK_SECRET_KEY`, `RESEND_API_KEY`, `IPINFO_TOKEN`, `GITHUB_TOKEN`, `CRON_SECRET`, `UNSUBSCRIBE_SECRET`, `ADMIN_METRICS_SECRET`, `SUPABASE_BEFORE_USER_CREATED_SECRET` (new on `dev`, not yet set) | Never in the repo or chat. `PAYSTACK_SECRET_KEY` must be the LIVE key matching the live public key. |
| **Configuration** | `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_ROOT_DOMAIN`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_USD_TO_NGN_RATE`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `PAYSTACK_TEST_EMAIL`, `NEXT_PUBLIC_SOCIAL_PROVIDERS` | `PAYSTACK_TEST_EMAIL` must equal the address of the account that runs the owner-only 500 Naira test. `NEXT_PUBLIC_SOCIAL_PROVIDERS` is `google` (set 2026-11-21; built into the page, so a change needs a redeploy; empty switches the buttons off). Setup and rollback: [google-signin-guide.md](google-signin-guide.md). |
| **Public by design** | `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Exposed to browsers. After the next merge no client code reads the Paystack public key; it can be removed later. |
| **Legacy plan-code path** (webhook only) | `PAYSTACK_BASIC_PLAN_CODE`, `PAYSTACK_PRO_PLAN_CODE`, `PAYSTACK_TEST_PLAN_CODE` | The webhook still recognises these so the existing Test 500 subscription and any renewals work. The `NEXT_PUBLIC_PAYSTACK_*_PLAN_CODE` twins are only a fallback for the same code; no client code reads them. |
| **Unused, safe to delete** | `NEXT_PUBLIC_META_PIXEL_ID` | The Meta Pixel was removed from the code. |

Optional, new on `dev`: `METRICS_EXCLUDE_EMAILS` (comma-separated extra addresses to leave out of every metric; demo, owner, test, Ecotronics/UpJobs and disposable addresses are already left out, see `lib/metrics/exclude.ts`).

**Disposable-e-mail block (new on `dev`, off until the owner switches it on):** Supabase > Authentication > Hooks > "Before User Created" > HTTP, URL `https://liveportfolio.site/api/auth/before-user-created`, generate the secret but do not enable yet; put the secret in Vercel as `SUPABASE_BEFORE_USER_CREATED_SECRET` (Sensitive) and deploy; then enable the hook. Rollback: disable the hook in Supabase. Without the secret the route allows every sign-up.

Absent on purpose (the code defaults apply): `LLM_MODEL` (default `gpt-4o-mini`), `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (Turnstile off), `PAYSTACK_PRICE_CHECK` (the plan-code path only logs a price mismatch; the new checkout always enforces the stored price), `PAYSTACK_EXPECTED_PRICES`.
Preview differs from Production in two ways: `LLM_MODEL` is set there (the Luna trial), and `GITHUB_TOKEN` is not (it is Sensitive and could not be copied). Preview and Production share one Supabase database and the live Paystack keys.

## 4. Database objects that must exist

| Object | Needed by | State |
|---|---|---|
| `usage_events` | import limits | run (per owner) |
| `portfolio_revisions` | History and undo | run (per owner) |
| `payment_intents` | **the checkout** | run (confirmed present on 2026-10-25 by an anonymous probe that is refused access, as designed) |
| `product_events` | funnel events and the daily report's funnel (new on `dev`) | **not run yet**: `supabase/manual/20261217100000_product_events.sql` (rollback in `supabase/rollbacks/`). Safe to run before the merge; without it nothing is recorded and nothing breaks. |
| `feedback_responses` | the three questions after publishing, and quotes approved from the daily e-mail for the homepage (new on `dev`) | **not run yet**: `supabase/manual/20261218100000_feedback_responses.sql` (rollback in `supabase/rollbacks/`). Safe to run before the merge; without it the dashboard card stays hidden, the homepage shows no quotes and the report says "Not collected yet". Approve/reject links are signed with `CRON_SECRET`. |

Check with: `select to_regclass('public.usage_events'), to_regclass('public.portfolio_revisions'), to_regclass('public.payment_intents');` (each must be non-null).
