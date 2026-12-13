-- Daily scheduled feed collection.
-- The collector secret is generated inside Supabase Vault and is never committed to the repository.

create extension if not exists pg_net with schema extensions;

select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'petech_job_collector_secret',
  'Secret used only by the scheduled PETECH job feed collector'
);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create or replace function public.get_job_collector_secret()
returns text
language sql
security definer
set search_path = ''
as $$
  select decrypted_secret
  from vault.decrypted_secrets
  where name = 'petech_job_collector_secret'
  limit 1;
$$;
revoke all on function public.get_job_collector_secret() from public, anon, authenticated;
grant execute on function public.get_job_collector_secret() to service_role;

-- 21:20 UTC is 00:20 Africa/Nairobi.
select cron.schedule(
  'petech-job-collector-daily',
  '20 21 * * *',
  $job$
    select net.http_post(
      url := 'https://dbyctyrdmiavslmtytig.supabase.co/functions/v1/collect-job-feeds',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'petech_job_collector_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 30000
    );
  $job$
);
