# Founding Pro: grant and revert SQL (owner runs these by hand)

Who this is for: only the people who replied YES to the founding-members message. The owner pastes **their user ids** (the `user_id`
column of the CSV from `scripts/export-built-not-live.ts`) into the lists below. Production Supabase, SQL editor.
**Run the dry run first, read it, then the grant. Nothing here touches payments or subscriptions.**

Two rules, both enforced in the SQL itself:

1. **Explicit ids only.** Every statement joins on a `chosen(id)` list. There is no version that updates "everyone unpublished".
2. **Only a portfolio with real content is published**: a name, a role, and at least one filled section (about, projects, experience,
   education or skills). The same rule is `hasRealContent` in `lib/founding/export.ts`, and the CSV's `has_content` column shows it, so
   you know before you send the message. This prevents the old `free_pro` invite bug, which published empty pages.

How it ends by itself: the nightly job `/api/cron/expire-plans` finds `users.plan_expires_at < now()` and sets `users.plan = 'unpublished'`,
unless the person has a running paid subscription. It never deletes content. So a grant needs no follow-up unless it must be undone early.

The grant has the same shape as the cohort grant in `app/api/bootcamp/redeem/route.ts` (`plan`, `plan_expires_at`, `published_at`), with
3 months instead of 6 and no cohort e-mails. It only changes rows that are `plan = 'unpublished'`: anyone who has paid, or already holds a
grant, is left alone.

## 1. Dry run (read only)

```sql
with chosen(id) as (values
  ('00000000-0000-0000-0000-000000000001'::uuid),
  ('00000000-0000-0000-0000-000000000002'::uuid)
)
select c.id,
       u.slug,
       u.plan,
       u.plan_expires_at,
       exists (
         select 1 from portfolios p
         where p.user_id = u.id
           and coalesce(btrim(p.content->>'name'), '') <> ''
           and coalesce(btrim(p.content->>'role'), '') <> ''
           and (
                coalesce(btrim(p.content->>'about'), '') <> ''
             or (case when jsonb_typeof(p.content->'projects')   = 'array' then jsonb_array_length(p.content->'projects')   else 0 end) > 0
             or (case when jsonb_typeof(p.content->'experience') = 'array' then jsonb_array_length(p.content->'experience') else 0 end) > 0
             or (case when jsonb_typeof(p.content->'education')  = 'array' then jsonb_array_length(p.content->'education')  else 0 end) > 0
             or (case when jsonb_typeof(p.content->'skills')     = 'array' then jsonb_array_length(p.content->'skills')     else 0 end) > 0
           )
       ) as has_content
from chosen c
left join users u on u.id = c.id
order by u.slug;
```

Check: one row per id, every `slug` filled in (an empty slug means the id is wrong), every `plan` is `unpublished`, every `has_content`
is true. Anyone failing a check will be skipped by the grant; tell them what to add first (the CSV's `missing_1` / `missing_2`).

## 2. Grant (3 months of Pro, live now)

```sql
begin;

with chosen(id) as (values
  ('00000000-0000-0000-0000-000000000001'::uuid),
  ('00000000-0000-0000-0000-000000000002'::uuid)
)
update users u
set plan            = 'pro',
    plan_expires_at = now() + interval '3 months',
    published_at    = coalesce(u.published_at, now())
from chosen c
where u.id = c.id
  and u.plan = 'unpublished'
  and exists (
    select 1 from portfolios p
    where p.user_id = u.id
      and coalesce(btrim(p.content->>'name'), '') <> ''
      and coalesce(btrim(p.content->>'role'), '') <> ''
      and (
           coalesce(btrim(p.content->>'about'), '') <> ''
        or (case when jsonb_typeof(p.content->'projects')   = 'array' then jsonb_array_length(p.content->'projects')   else 0 end) > 0
        or (case when jsonb_typeof(p.content->'experience') = 'array' then jsonb_array_length(p.content->'experience') else 0 end) > 0
        or (case when jsonb_typeof(p.content->'education')  = 'array' then jsonb_array_length(p.content->'education')  else 0 end) > 0
        or (case when jsonb_typeof(p.content->'skills')     = 'array' then jsonb_array_length(p.content->'skills')     else 0 end) > 0
      )
  )
returning u.id, u.slug, u.plan, u.plan_expires_at;

-- The returned row count must equal the number of dry-run rows that passed every check. If it does not: rollback;
commit;
```

## 3. Revert (undo a grant early)

Sets the listed people back to Free (portfolio kept, page no longer public). It skips anyone with a running paid subscription, the same
rule the nightly job uses, so it can never take away something a person paid for. It only touches rows that look like this grant
(`plan = 'pro'` with an end date).

```sql
begin;

with chosen(id) as (values
  ('00000000-0000-0000-0000-000000000001'::uuid)
)
update users u
set plan = 'unpublished',
    plan_expires_at = null
from chosen c
where u.id = c.id
  and u.plan = 'pro'
  and u.plan_expires_at is not null
  and not exists (
    select 1 from subscriptions s
    where s.user_id = u.id
      and s.status in ('active', 'cancelled')
      and s.expires_at > now()
  )
returning u.id, u.slug, u.plan;

commit;
```

`published_at` is left as it is on revert: it is only a timestamp ("live" means `plan <> 'unpublished'`), and the grant kept any
earlier value.

## Known limits (from `docs/founding-members-plan.md` section 0)

- This is for people who have **not** paid. Giving Pro on top of a paid Basic needs the grants table in that plan; this SQL skips Basic
  payers anyway.
- No e-mail is sent by the grant. The outreach message is sent separately.
