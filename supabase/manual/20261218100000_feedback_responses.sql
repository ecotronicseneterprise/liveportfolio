-- LivePortfolio: the three questions asked after a portfolio goes live (P5 #19), one row per account, and the owner's approval of
-- a public sentence (P5 #23). A sentence reaches the homepage only when consent = true AND status = 'approved'.
-- gift is set by the server (no real payment on the account), never by the person, and is shown next to the quote.
-- RUN BY HAND in the Supabase SQL editor (see manual/README.md). Until it runs, the card saves nothing and the homepage shows no quotes.
-- NEW TABLE RULE: RLS on and browser roles lose every privilege in the SAME migration. Only the service role touches this table.
-- Rollback: supabase/rollbacks/20261218100000_feedback_responses.rollback.sql
begin;

create table if not exists public.feedback_responses (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null unique references auth.users (id) on delete cascade,
  disappointed  text not null check (disappointed in ('very', 'somewhat', 'not')),
  use_case      text not null check (use_case in ('job', 'clients', 'role', 'create', 'study', 'speaking', 'other')),
  by_when       text check (char_length(by_when) <= 40),
  quote         text check (char_length(quote) <= 280),
  consent       boolean not null default false,
  display_name  text check (char_length(display_name) <= 80),
  display_role  text check (char_length(display_role) <= 80),
  gift          boolean not null default false,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists feedback_responses_status_idx on public.feedback_responses (status, consent);

alter table public.feedback_responses enable row level security;
revoke all on table public.feedback_responses from anon, authenticated;

commit;

-- Check (should return: rls on, no grants for anon/authenticated):
-- select relrowsecurity from pg_class where oid = 'public.feedback_responses'::regclass;
-- select grantee, privilege_type from information_schema.role_table_grants where table_name = 'feedback_responses' and grantee in ('anon','authenticated');
