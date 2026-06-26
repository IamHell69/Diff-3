
create table public.ai_daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  weak_areas jsonb not null default '[]'::jsonb,
  plan jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, plan_date)
);
grant select, insert, update, delete on public.ai_daily_plans to authenticated;
grant all on public.ai_daily_plans to service_role;
alter table public.ai_daily_plans enable row level security;
create policy "own_daily_plans" on public.ai_daily_plans for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.ai_sim_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  difficulty text not null,
  specialty text,
  hidden_patient jsonb not null,
  status text not null default 'active',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  debrief jsonb
);
grant select, insert, update, delete on public.ai_sim_sessions to authenticated;
grant all on public.ai_sim_sessions to service_role;
alter table public.ai_sim_sessions enable row level security;
create policy "own_sim_sessions" on public.ai_sim_sessions for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.ai_sim_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.ai_sim_sessions(id) on delete cascade,
  role text not null,
  content text not null,
  emotional_snapshot jsonb,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.ai_sim_messages to authenticated;
grant all on public.ai_sim_messages to service_role;
alter table public.ai_sim_messages enable row level security;
create policy "own_sim_messages" on public.ai_sim_messages for all to authenticated
  using (exists (select 1 from public.ai_sim_sessions s where s.id = session_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.ai_sim_sessions s where s.id = session_id and s.user_id = auth.uid()));

create table public.ai_sim_orders (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.ai_sim_sessions(id) on delete cascade,
  kind text not null,
  label text not null,
  ordered_at timestamptz not null default now(),
  available_at timestamptz not null,
  result jsonb,
  resolved boolean not null default false
);
grant select, insert, update, delete on public.ai_sim_orders to authenticated;
grant all on public.ai_sim_orders to service_role;
alter table public.ai_sim_orders enable row level security;
create policy "own_sim_orders" on public.ai_sim_orders for all to authenticated
  using (exists (select 1 from public.ai_sim_sessions s where s.id = session_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.ai_sim_sessions s where s.id = session_id and s.user_id = auth.uid()));

create index ai_sim_orders_session_idx on public.ai_sim_orders(session_id, available_at);
create index ai_sim_messages_session_idx on public.ai_sim_messages(session_id, created_at);
create index ai_sim_sessions_user_idx on public.ai_sim_sessions(user_id, started_at desc);
