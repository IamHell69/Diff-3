create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('bug','feature','general','other')),
  message text not null check (char_length(message) between 1 and 4000),
  email text,
  page_path text,
  user_agent text,
  os text,
  screen_size text,
  app_version text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
grant select, insert on public.feedback to authenticated;
grant insert on public.feedback to anon;
grant all on public.feedback to service_role;
alter table public.feedback enable row level security;
create policy "feedback_insert_any" on public.feedback for insert to anon, authenticated with check (true);
create policy "feedback_select_own" on public.feedback for select to authenticated using (user_id = auth.uid());

create table public.analytics_events (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete set null,
  session_id text,
  event_name text not null check (char_length(event_name) between 1 and 80),
  page_path text,
  duration_ms integer,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index analytics_events_event_idx on public.analytics_events (event_name, created_at desc);
create index analytics_events_user_idx on public.analytics_events (user_id, created_at desc);
create index analytics_events_path_idx on public.analytics_events (page_path, created_at desc);
grant insert on public.analytics_events to anon, authenticated;
grant all on public.analytics_events to service_role;
alter table public.analytics_events enable row level security;
create policy "analytics_insert_any" on public.analytics_events for insert to anon, authenticated with check (true);