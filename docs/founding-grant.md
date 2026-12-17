# Founding Pro: grant and revert SQL (owner runs these by hand)

Who this is for: people on the built-but-not-live list (`scripts/export-built-not-live.ts`) whom the owner picks for 3 months of free
Pro. Production Supabase, SQL editor. **Run the dry run first, read it, then the grant. Nothing here touches payments or subscriptions.**

How it ends by itself: the nightly job `/api/cron/expire-plans` finds `users.plan_expires_at < now()` and sets `users.plan = 'unpublished'`,
unless the person has a running paid subscription. It never deletes content. So a grant needs no follow-up unless it must be undone early.

This is the same shape as the cohort grant in `app/api/bootcamp/redeem/route.ts` (`plan`, `plan_expires_at`, `published_at`), with
3 months instead of 6 and no cohort e-mails. It only ever changes rows that are `plan = 'unpublished'`: anyone who has paid, or already
holds a grant, is left alone.

## 1. Who will be changed (dry run, read only)

Put the chosen e-mail addresses in the list. Lower-case them; the match is case-insensitive anyway.

```sql
with chosen(email) as (values
  ('person1@example.com'),
  ('person2@example.com')
)
select u.id, u.email, u.slug, u.plan, u.plan_expires_at, u.published_at,
       exists (select 1 from portfolios p where p.user_id = u.id) as has_portfolio
from users u
join chosen c on lower(u.email) = lower(c.email)
order by u.email;
```

Check: one row per address, every `plan` is `unpublished`, every `has_portfolio` is true. A missing row means a typo in the address.

## 2. Grant (3 months of Pro, live now)

```sql
begin;

with chosen(email) as (values
  ('person1@example.com'),
  ('person2@example.com')
)
update users u
set plan            = 'pro',
    plan_expires_at = now() + interval '3 months',
    published_at    = coalesce(u.published_at, now())
from chosen c
where lower(u.email) = lower(c.email)
  and u.plan = 'unpublished'
  and exists (select 1 from portfolios p where p.user_id = u.id)
returning u.id, u.slug, u.plan, u.plan_expires_at;

-- The returned row count must equal the dry-run count. If it does not: rollback;
commit;
```

## 3. Revert (undo a grant early)

Sets the chosen people back to Free (portfolio kept, page no longer public). It skips anyone with a running paid subscription, the same
rule the nightly job uses, so it can never take away something a person paid for. It only touches rows that look like this grant
(`plan = 'pro'` with an end date).

```sql
begin;

with chosen(email) as (values
  ('person1@example.com')
)
update users u
set plan = 'unpublished',
    plan_expires_at = null
from chosen c
where lower(u.email) = lower(c.email)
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

- This is for people who have **not** paid. Giving Pro on top of a paid Basic needs the grants table in that plan; do not use this SQL for
  Basic payers (it would skip them anyway).
- No e-mail is sent by the grant. The outreach message is sent separately.
