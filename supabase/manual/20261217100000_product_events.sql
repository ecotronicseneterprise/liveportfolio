-- LivePortfolio funnel events, written by the server only (lib/events.ts). No PostHog, no browser writes, no CV or portfolio text:
-- an event is a fixed name, the account it belongs to, and at most a few small allow-listed values.
-- RUN BY HAND in the Supabase SQL editor (see manual/README.md). Until it runs, the app keeps working and simply records nothing.
-- NEW TABLE RULE: RLS on and browser roles lose every privilege in the SAME migration. Only the service role touches this table.
-- Rollback: supabase/rollbacks/20261217100000_product_events.rollback.sql
begin;

create table if not exists public.product_events (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users (id) on delete cascade,
  name       text not null check (name in (
               'account_created', 'cv_upload', 'generate', 'edit', 'paywall_view', 'publish_click',
               'pay_start', 'pay_success', 'claim_reserve', 'claim_publish', 'survey_answered',
               'share_click', 'invite_sent', 'invite_used')),
  props      jsonb not null default '{}'::jsonb check (jsonb_typeof(props) = 'object' and octet_length(props::text) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists product_events_name_time_idx on public.product_events (name, created_at desc);
create index if not exists product_events_user_idx on public.product_events (user_id, name);

alter table public.product_events enable row level security;
revoke all on table public.product_events from anon, authenticated;

commit;

-- Check (should return: rls on, no grants for anon/authenticated):
-- select relrowsecurity from pg_class where oid = 'public.product_events'::regclass;
-- select grantee, privilege_type from information_schema.role_table_grants where table_name = 'product_events' and grantee in ('anon','authenticated');
