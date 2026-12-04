-- Run ONCE in Supabase SQL Editor: feedback table + on/off switch
alter table event add column if not exists feedback_open boolean not null default false;
create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  name text not null, institution text not null, mobile text not null,
  overall int not null check (overall between 1 and 5),
  arrangements int check (arrangements between 1 and 5),
  session_ratings jsonb default '{}'::jsonb,
  comments text);
create unique index if not exists feedback_mobile_unique on feedback(mobile);
alter table feedback enable row level security;
drop policy if exists adm_fb on feedback;
create policy adm_fb on feedback for all using (is_admin()) with check (is_admin());
grant all on feedback to service_role;
