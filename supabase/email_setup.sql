-- =====================================================================
-- Phase 5: Email notifications & weekly HOD digest setup (optional)
-- Run ONLY after deploying the Edge Functions and setting secrets:
--   supabase/functions/notify-status-email
--   supabase/functions/weekly-hod-digest
-- Replace placeholders (<PROJECT_REF>, <WEBHOOK_SECRET>, <DIGEST_SECRET>)
-- in Supabase SQL Editor — NEVER commit real secrets to Git!
-- =====================================================================

-- 1. Enable extensions needed for scheduled HTTP calls (Dashboard > Database > Extensions)
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 2. Status-change emails (recommended via Dashboard UI):
--    Dashboard > Database > Webhooks > Create a new webhook
--    - Name:          notify-status-email
--    - Table:         public.notifications
--    - Events:        INSERT
--    - Type:          Supabase Edge Function -> notify-status-email
--    - HTTP Header:   x-webhook-secret = <your WEBHOOK_SECRET>

-- 3. Weekly HOD digest (every Monday at 09:00 IST = 03:30 UTC):
--    Store your project URL and digest secret in Vault first:
--
--    select vault.create_secret('https://<PROJECT_REF>.supabase.co', 'campusfix_project_url');
--    select vault.create_secret('<DIGEST_SECRET>', 'campusfix_digest_secret');
--
--    Then schedule the weekly job:
--
--    select cron.schedule(
--      'weekly-hod-digest',
--      '30 3 * * 1',
--      $$
--      select net.http_post(
--        url := (select decrypted_secret from vault.decrypted_secrets where name = 'campusfix_project_url')
--               || '/functions/v1/weekly-hod-digest',
--        headers := jsonb_build_object(
--          'Content-Type', 'application/json',
--          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'campusfix_digest_secret')
--        ),
--        body := '{}'::jsonb
--      );
--      $$
--    );
