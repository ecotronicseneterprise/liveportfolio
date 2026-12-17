-- Rollback for manual/20261218100000_feedback_responses.sql. Deletes the survey answers and any approved quotes.
-- The app keeps working without the table: the dashboard card saves nothing, the homepage shows no quotes,
-- and the daily report leaves the survey section out.
-- To hide one quote instead of dropping everything: update public.feedback_responses set status = 'rejected', decided_at = now() where id = '<id>';
begin;
drop table if exists public.feedback_responses;
commit;
