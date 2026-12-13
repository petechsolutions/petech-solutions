-- PETECH SOLUTIONS Job Portal schema
-- Applied to the dedicated petech-jobs-portal Supabase project.

create extension if not exists pg_cron with schema pg_catalog;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists public.job_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source_url text not null unique,
  feed_url text,
  source_type text not null default 'rss' check (source_type in ('rss','json')),
  category text,
  is_enabled boolean not null default true,
  last_checked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  employer text not null,
  category text not null default 'Other',
  location text,
  summary text,
  description text,
  qualifications text,
  source_id uuid references public.job_sources(id) on delete set null,
  source_url text not null unique,
  application_url text not null,
  published_on date,
  closes_on date not null,
  status text not null default 'pending' check (status in ('pending','active','rejected','expired','withdrawn')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified','verified')),
  collected_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.collection_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  sources_checked integer not null default 0,
  jobs_found integer not null default 0,
  errors integer not null default 0,
  notes text
);
create index if not exists jobs_public_active_idx on public.jobs (status, closes_on desc);
create index if not exists jobs_category_idx on public.jobs (category);
create index if not exists jobs_location_idx on public.jobs (location);
create index if not exists jobs_source_id_idx on public.jobs (source_id);
create index if not exists job_sources_enabled_idx on public.job_sources (is_enabled);

alter table public.admin_users enable row level security;
alter table public.job_sources enable row level security;
alter table public.jobs enable row level security;
alter table public.collection_runs enable row level security;

create policy "admins can read own admin record" on public.admin_users
for select to authenticated using (user_id = (select auth.uid()));
create policy "public and admins can read jobs" on public.jobs
for select to anon, authenticated
using (
  (status = 'active' and verification_status = 'verified' and closes_on >= (now() at time zone 'Africa/Nairobi')::date)
  or exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()))
);
create policy "admins can insert jobs" on public.jobs
for insert to authenticated
with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "admins can update jobs" on public.jobs
for update to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "admins can delete jobs" on public.jobs
for delete to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "admins can manage sources" on public.job_sources
for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));
create policy "admins can read collection runs" on public.collection_runs
for select to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = (select auth.uid())));

create or replace function public.archive_expired_jobs()
returns integer language plpgsql security definer set search_path = public
as $$
declare affected integer;
begin
 update public.jobs set status='expired',updated_at=now()
 where status='active' and closes_on < (now() at time zone 'Africa/Nairobi')::date;
 get diagnostics affected = row_count;
 return affected;
end;
$$;
revoke all on function public.archive_expired_jobs() from public, anon, authenticated;
grant execute on function public.archive_expired_jobs() to service_role;

-- 21:05 UTC is 00:05 Africa/Nairobi.
select cron.schedule('petech-jobs-expire-daily','5 21 * * *','select public.archive_expired_jobs();');
