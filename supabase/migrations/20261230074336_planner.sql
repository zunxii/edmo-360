create table public.profiles (
  id uuid primary key references auth.users(id),
  role text not null check (role in ('marketing','advisor'))
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles,
  title text not null,
  event_type text not null,
  program text not null,
  event_at timestamptz not null,
  audience text not null,
  goal integer not null check (goal > 0),
  budget_cents bigint not null check (budget_cents >= 0),
  status text not null default 'draft' check (status in
    ('draft','recommendations_ready','in_review','ready_to_launch','launched')),
  version integer not null default 1,
  created_at timestamptz not null default now()
);
create index campaigns_creator_idx on public.campaigns(creator_id);
create index campaigns_recent_idx on public.campaigns(created_at desc);

create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns,
  channel text not null,
  audience text not null,
  reason text not null,
  budget_cents bigint not null check (budget_cents >= 0),
  cost_per_registration_cents integer check (cost_per_registration_cents > 0),
  estimated_registrations integer not null check (estimated_registrations >= 0),
  selected boolean not null default false,
  unique (campaign_id,channel)
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns,
  kind text not null check (kind in ('ad','landing_page','registration_form')),
  channel text,
  content jsonb not null,
  revision integer not null default 1,
  approved_by uuid references public.profiles,
  approved_at timestamptz,
  check ((approved_at is null) = (approved_by is null)),
  check ((kind = 'ad') = (channel is not null)),
  foreign key (campaign_id,channel) references public.recommendations(campaign_id,channel),
  unique nulls not distinct (campaign_id,kind,channel)
);
create index assets_approver_idx on public.assets(approved_by);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns,
  user_id uuid not null references public.profiles,
  action text not null,
  entity_id uuid not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_campaign_idx on public.audit_logs(campaign_id,created_at desc);
create index audit_user_idx on public.audit_logs(user_id);

create table public.launches (
  campaign_id uuid primary key references public.campaigns,
  launched_by uuid not null references public.profiles,
  launched_at timestamptz not null default now(),
  snapshot jsonb not null
);
create index launches_actor_idx on public.launches(launched_by);

-- Profiles are provisioned only by the trusted setup script.
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated, service_role;
grant select on public.profiles to authenticated;
grant select, insert, update on public.profiles to service_role;
create policy own_profile on public.profiles for select to authenticated
  using (id = (select auth.uid()));

-- No browser writes. Future workflow transactions must enforce approval gates.
do $$
declare
  relation text;
begin
  foreach relation in array array['campaigns','recommendations','assets','audit_logs','launches']
  loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', relation);
    execute format('grant select on public.%I to authenticated, service_role', relation);
    execute format('create policy marketing_read on public.%I for select to authenticated
      using (exists (select 1 from public.profiles where id = (select auth.uid()) and role = ''marketing''))', relation);
  end loop;
end $$;
