-- Rollback for manual/20261217100000_product_events.sql. Deletes the funnel events (they are measurement only; nothing else reads them).
-- The app keeps working without the table: lib/events.ts records nothing and the daily report shows the funnel as unavailable.
begin;
drop table if exists public.product_events;
commit;
