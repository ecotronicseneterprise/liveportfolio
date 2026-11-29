# Import connectors

`POST /api/import` (feature-flagged) and `POST /api/parse-cv` (alias) turn a CV, pasted text or a GitHub username into a draft for the `/create` form. Code: `lib/connectors/`.

## Final architecture

`PDF/DOCX extraction -> TypeScript business logic -> LLM structuring -> normalization, provenance and validation`

- Native PDF/DOCX extraction is the only supported implementation.
- Pasted text bypasses document extraction and goes straight into the TypeScript pipeline.
- Contact fields are deterministic: email, phone, GitHub and LinkedIn are extracted locally, never invented by the model.
- OCR is **not** supported in the current release. Scanned or image-only PDFs should be re-exported as text PDFs or uploaded as DOCX.
- OCR and alternative-parser benchmarking remain separate future work.

### Phone selection

`libphonenumber-js/max` validates numbers against full numbering metadata. Local numbers use Nigeria as the default country; explicit international calling codes are honoured, including Nigerian `234` without `+`. Selected numbers are returned as E.164 in `profile.phone`/`draft.phone`; phone provenance includes the original matched spelling. No contact numbers come from the model.

Selection scores contact labels and explicit primary/preferred labels within the contact section. Reference/employment sections, third-party labels and labelled IDs/accounts/dates are excluded. Repeated spellings of one number are deduplicated; tied distinct numbers produce a warning and no selection. This is conservative contextual detection, not proof of ownership: unlabelled IDs resembling valid numbers and unfamiliar section headings remain limitations.

The existing onboarding review/storage allow-list is unchanged: extracted phone data is available in the import API, but is not automatically persisted or published by onboarding. Phone details can still be entered explicitly in the dashboard.

### Bounded execution and errors

Both file readers run in a terminable worker: 15-second deadline, 128 MB V8 heap, two active extractions per Node process (excess returns 503). Platform memory limits must also cover native allocations. Limits remain 5 MB/file, six PDF pages and 40-12,000 characters. DOCX inflation is bounded to 200 entries, 20 MB total and 5 MB per XML part; PDF text items and annotations are capped at 30,000 and 1,000 respectively. No uploaded files are written to disk.

The existing LLM gateway has a 20-second abort deadline and zero automatic retries. File errors remain 422/413, missing parser infrastructure 503, extraction/AI timeout 504 and unexpected processing faults 500. Request IDs and stage durations are logged without document contents or filenames. Both endpoints preserve warnings/provenance. Pasted text does not start a parser worker.

## Env

| Var | Where | Purpose |
|---|---|---|
| `IMPORT_ENABLED=true` | server | enables `/api/import` (otherwise 404) |
| `CV_EXTRACTION_ENGINE=native` | server | optional; native is the default and only supported engine; other values fail explicitly |
| `NEXT_PUBLIC_IMPORT_ENABLED=true` | build time | shows the GitHub / paste-text options on `/create` |
| `GITHUB_TOKEN` | server only | optional; lifts GitHub API limit 60/h → 5000/h. Never sent to the client or logged |
| `IMPORT_DAILY_CALL_CAP` | server | best-effort in-process cap on AI-backed imports/day (0 = off) |
| `TRUSTED_IP_HEADER` | server | name of a header that is *proven* to carry the client IP (see below). Unset → all callers share one bucket |

## Client IP — what was verified, what was not

- The Caddyfile is **not in the repo** and I did not SSH to production, so the live config is unverified.
- `docs/deployment.md` shows `header_up X-Real-IP {remote_host}`. If Cloudflare proxies the site (PRD says it does), `{remote_host}` is a **Cloudflare edge IP**, so `x-real-ip` would be the same few values for everyone.
- Every existing route (`generate`, `parse-cv`, `check-slug`, `subscribe`, …) uses the **first** `x-forwarded-for` entry. That entry is client-supplied unless Caddy overwrites it, so those per-IP limits are bypassable by sending a header.
- A trustworthy source exists only if (a) Cloudflare sets `CF-Connecting-IP` **and** (b) the origin (89.167.93.25) accepts :80/:443 only from Cloudflare ranges (firewall / Caddy `remote_ip`). Otherwise anyone hitting the origin directly can forge it.

To verify (read-only, on the VPS): `cat /etc/caddy/Caddyfile`, `sudo ufw status` / Hetzner firewall rules, and `curl -sI --resolve liveportfolio.site:443:89.167.93.25 https://liveportfolio.site` from outside Cloudflare — it should fail if the origin is locked down.

Until then `clientIp()` returns `'unknown'` unless `TRUSTED_IP_HEADER` is set.

## Rate limiting — current state and limitation

Existing persistent mechanisms were inspected (`lib/schema.sql`): `users`, `portfolios`, `payments`, `subscriptions`, `analytics_events` (has `ip_hash`, but for portfolio views and written by a different pipeline), `career_scores`, `email_subscribers`, `invite_tokens`. None is keyed for pre-signup, per-IP, per-day counting. Imports happen **before sign-up**, so per-user limits cannot apply either.

Therefore no persistent limiter is shipped. What exists:

- `/api/import` and `lib/connectors/limits.ts`: in-process per-IP and global-daily counters. **These reset on restart/deploy and are not shared across instances. They are a backstop, not security.**
- `/api/parse-cv` keeps its original in-memory 3/IP/hour limiter, unchanged.
- `/api/import` ships **disabled** (`IMPORT_ENABLED` unset).

Recommended real controls, none needing schema changes:
1. Cloudflare rate-limiting rule (or Turnstile) on `/api/import` and `/api/parse-cv`.
2. A monthly hard spend limit on the OpenAI project (global kill switch).

### Proposal (needs approval — NOT applied)

If a persistent limiter is still wanted:

```sql
create table import_usage (
  key   text not null,          -- 'ip:<sha256(ip)>' or 'global'
  day   date not null default current_date,
  count int  not null default 0,
  primary key (key, day)
);
-- service-role only; RLS on with no policies.
alter table import_usage enable row level security;

create function import_hit(p_key text, p_limit int) returns boolean
language sql security definer as $$
  insert into import_usage(key) values (p_key)
  on conflict (key, day) do update set count = import_usage.count + 1
  returning count <= p_limit;
$$;
```

Only worthwhile once `TRUSTED_IP_HEADER` is verified; keying on a spoofable IP just moves the problem into the database.

## GitHub cache

1h TTL, in-process `Map`, max 200 entries (oldest evicted). Cleared on every restart/deploy, not shared between instances. Fine for a single PM2 fork-mode process.

## Privacy

The existing `lib/llm` gateway pseudonymises detected contact details and caller-supplied names before structuring, then restores placeholders locally. Detection is best-effort; the remaining CV text still reaches OpenAI and is not anonymous. See [pii-gateway.md](pii-gateway.md). Do not log original text, contacts or provenance values.

## Known limitations

- Scanned / image-only PDFs return `no_text` (no OCR yet).
- Prompt injection in a CV can only influence that user's own draft (schema-enforced output, reviewed in the form), but it is not otherwise filtered.
- Email, phone and GitHub/LinkedIn profile URLs are detected locally, not taken from model output. Project URLs from the model are kept only if they appear in the source text.

### Wrapped links

PDF, DOCX and pasted text share a conservative URL repair step before local contact detection and AI structuring. It joins line breaks after URL hyphens, underscores and percent signs, plus GitHub's root slash and LinkedIn's `/in/` slash. Following text is preserved; ordinary hyphenated prose and complete profiles with trailing slashes are not joined. Profile candidates are validated by host and path; repository links are not treated as personal GitHub profiles.

Arbitrary breaks inside words are not guessed. No links are fetched and no extra AI calls are added.

Detected GitHub/LinkedIn profile links are returned as absolute HTTP(S) URLs, including when Word displays only `github.com/name` or `linkedin.com/in/name`. This prevents the strict onboarding URL validator from dropping otherwise valid extracted links. Other embedded URLs remain in the text sent through the existing structuring/normalization path; a general personal website is not a dedicated onboarding field.

### Embedded links and file readers

- PDF imports use `pdfjs-dist` (Node 22.13+ or 24+), replacing the old `pdf-parse` reader that intermittently failed with `bad XRef entry` on valid generated files. Each document has its own loading task, destroyed even on errors. The six-page limit is checked before extracting pages.
- PDF link annotations are included alongside the page's text, with the overlapping visible label where available. DOCX imports use Mammoth's document tree to preserve hyperlink targets next to their labels, and preserve explicit line breaks. A label such as "LinkedIn" no longer loses its destination.
- Only HTTP(S) targets without credentials and single-address `mailto:` links are accepted. Script/file actions and internal document jumps are ignored. Word external-file access is off; embedded images are not loaded. The extracted links go through the existing PII gateway before AI structuring; contact fields still come from local detection.
- PDF.js is a production dependency and stays external to the Next.js bundle. Both import routes trace the native worker, PDF assets and the Word/ZIP readers' transitive dependencies into the serverless deployment. Re-run the traced check after dependency upgrades. No database migration or new required environment variable is needed.
- Regression checks use synthetic PDFs and Word files, mocked AI and no target fetching: embedded profiles/project links/mailto, repeated/concurrent PDF reads, six versus seven pages, scans, encryption and corrupt files.
- Run `npm run check:import-build` after building (or use `npm run verify`). This copies the production-traced files into a temporary directory and calls both compiled upload handlers with synthetic PDFs/DOCX and mocked AI. It checks contacts, normalization, provenance, pasted text and page/no-text errors. It catches production-only bundling failures that source tests cannot: Webpack rewrites `require.resolve()` into a numeric module ID, so resource paths must use the traced `node_modules/pdfjs-dist` directory instead. `NEXT_BUILD_DIR` selects an isolated build when needed.

## GitHub connector (rewritten)

Flow: `GET /users/:login` → REST search `user:<login> fork:false archived:false` (100/page, ≤ 10 pages = GitHub's 1,000-result cap; falls back to the plain repo listing when the search quota is exhausted) → README-existence `HEAD` for the 15 best preliminary repos (skipped with a warning when the unauthenticated core quota is low) → scored ranking → ≤ 10 `project_candidates`, best 6 flagged `selected` (score ≥ 3).

- **Pinned repos (GraphQL `pinnedItems`) are not implemented.** They need a `GITHUB_TOKEN`; unauthenticated GraphQL has a quota of 0 and no token was available, so it was never verified on a real account.
- **Scoring** (`lib/connectors/github-rank.ts`, constants at the top): push recency (e^(-age/365 d) × 3), description length, README present, homepage, topics (≤ 5), size (stub < 10 KB penalised, log-scaled above), stars (log, tie-breaker), placeholder/tutorial name penalty. Excluded: forks, archived, the profile-README repo, `.github`, and `<login>.github.io` unless it is the only live site.
- **Fields**: candidates carry `repo_url` and `live_url` separately. The draft's `projects[].url` is `live_url ?? repo_url` (unchanged contract); see the proposal below. Descriptions are cut at a word boundary with `…` (≤ 200 chars, applies to every connector). `avatar_url` (GitHub CDN hosts only) is imported and used when no photo is uploaded. `blog` is used only to decide whether `<login>.github.io` is the only live site — it is not stored because nothing displays it.
- **Skills**: whitelist alias table (`github-skills.ts`): `Jupyter Notebook → Python`, HTML/CSS low weight, typos mapped (`opeanai → OpenAI`), everything not in the table dropped; selected repos vote fully, other candidates ×0.25; ≤ 12.
- **README one-liner** (off by default; `GITHUB_README_SUMMARY=true`): only for selected repos whose description is under 25 chars; README excerpt → `callLLM` (`pii: 'redact'`) → one sentence → accepted only if grounded in the excerpt (`grounding.ts`: single sentence, no URL, every number present, ≥ 75% of content words present). Flagged `ai_description` so the form shows "AI-suggested — please check". Token counts are logged (`[github-readme] repo=… tokens in=… out=…`), never content.
- **Caching**: 1 h in-process cache with ETag revalidation (`If-None-Match`; a 304 costs no quota). Per Node process, cleared on restart, not shared between instances.
- **Exclude list**: `importGithub(login, { exclude })`, and `github_exclude` (comma/newline separated) on `POST /api/import`; the review form's "Hide" button feeds it on re-import.
- **Limit**: the form and `/api/generate` take at most 4 projects, so the ranking pre-selects at most 4 candidates (`RANK.selectedCount`). Up to 10 candidates are listed; the user can swap which 4 are ticked.
- **Validation of values that reach the browser** (`lib/connectors/safe-url.ts`, exact-host checks, never `startsWith`): avatars only from `https://avatars.githubusercontent.com` (no port, no credentials); links http(s) only; LinkedIn only `linkedin.com/in/…`; `github_exclude` entries must be repo names (`[A-Za-z0-9._-]`, optional `owner/`), max 50, max 8 KB raw, invalid entries are dropped.
