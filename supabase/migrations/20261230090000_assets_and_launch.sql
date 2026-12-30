-- Phase 4: Asset drafting, approvals, plan reopening, and atomic simulated launch.
-- Only the verified Next.js server calls these transactions. No browser DML grants.
grant insert, update, delete on public.assets to service_role;
grant insert on public.launches to service_role;

create or replace function public.reopen_campaign_plan(
  actor uuid, target uuid, expected_version integer
) returns integer language plpgsql security invoker set search_path = '' as $$
declare
  campaign public.campaigns;
begin
  if not exists (select 1 from public.profiles where id = actor and role = 'marketing') then
    raise exception 'Marketing required' using errcode = '42501';
  end if;

  select * into campaign from public.campaigns where id = target for update;
  if not found or campaign.version is distinct from expected_version
     or campaign.status not in ('in_review', 'ready_to_launch') then
    raise exception 'Refresh the campaign' using errcode = '40001';
  end if;

  delete from public.assets where campaign_id = target;

  update public.campaigns
     set status = 'recommendations_ready',
         version = version + 1
   where id = target
   returning * into campaign;

  insert into public.audit_logs(campaign_id, user_id, action, entity_id, metadata)
  values (
    campaign.id,
    actor,
    'plan.reopen',
    campaign.id,
    jsonb_build_object('version', campaign.version)
  );

  return campaign.version;
end $$;

create or replace function public.generate_campaign_assets(
  actor uuid, target uuid, expected_version integer, items jsonb
) returns integer language plpgsql security invoker set search_path = '' as $$
declare
  campaign public.campaigns;
  expected_count integer;
begin
  if not exists (select 1 from public.profiles where id = actor and role = 'marketing') then
    raise exception 'Marketing required' using errcode = '42501';
  end if;

  select * into campaign from public.campaigns where id = target for update;
  if not found or campaign.version is distinct from expected_version
     or campaign.status <> 'in_review' then
    raise exception 'Refresh the campaign' using errcode = '40001';
  end if;

  if exists (select 1 from public.assets where campaign_id = target) then
    raise exception 'Assets already generated' using errcode = '23505';
  end if;

  select count(*) + 2 into expected_count
    from public.recommendations
   where campaign_id = target and selected;

  if items is null or jsonb_array_length(items) is distinct from expected_count then
    raise exception 'Invalid asset set';
  end if;

  insert into public.assets(campaign_id, kind, channel, content)
  select target, a.kind, a.channel, a.content
    from jsonb_to_recordset(items) as a(kind text, channel text, content jsonb);

  -- Verify every selected channel has an ad and shared assets exist.
  if exists (
    select 1 from public.recommendations r
     where r.campaign_id = target and r.selected
       and not exists (
         select 1 from public.assets a
          where a.campaign_id = target and a.kind = 'ad' and a.channel = r.channel
       )
  ) or (
    select count(*) from public.assets a
     where a.campaign_id = target and a.kind in ('landing_page', 'registration_form')
  ) <> 2 then
    raise exception 'Invalid asset set';
  end if;

  update public.campaigns
     set version = version + 1
   where id = target
   returning * into campaign;

  insert into public.audit_logs(campaign_id, user_id, action, entity_id, metadata)
  values (
    campaign.id,
    actor,
    'assets.generate',
    campaign.id,
    jsonb_build_object('count', expected_count, 'version', campaign.version)
  );

  return campaign.version;
end $$;

create or replace function public.save_campaign_asset(
  actor uuid, asset_id uuid, expected_revision integer, new_content jsonb, operation text
) returns integer language plpgsql security invoker set search_path = '' as $$
declare
  asset_row public.assets;
  campaign public.campaigns;
begin
  if not exists (select 1 from public.profiles where id = actor and role = 'marketing') then
    raise exception 'Marketing required' using errcode = '42501';
  end if;

  if operation is null or operation not in ('edit', 'regenerate') then
    raise exception 'Invalid operation';
  end if;

  select * into asset_row from public.assets where id = asset_id for update;
  if not found or asset_row.revision is distinct from expected_revision then
    raise exception 'Refresh the asset' using errcode = '40001';
  end if;

  select * into campaign from public.campaigns where id = asset_row.campaign_id for update;
  if not found or campaign.status not in ('in_review', 'ready_to_launch') then
    raise exception 'Campaign is locked' using errcode = '40001';
  end if;

  update public.assets
     set content = new_content,
         revision = revision + 1,
         approved_by = null,
         approved_at = null
   where id = asset_id
   returning * into asset_row;

  update public.campaigns
     set status = 'in_review',
         version = version + 1
   where id = campaign.id
   returning * into campaign;

  insert into public.audit_logs(campaign_id, user_id, action, entity_id, metadata)
  values (
    campaign.id,
    actor,
    'asset.' || operation,
    asset_row.id,
    jsonb_build_object(
      'kind', asset_row.kind,
      'channel', asset_row.channel,
      'revision', asset_row.revision
    )
  );

  return asset_row.revision;
end $$;

create or replace function public.approve_campaign_asset(
  actor uuid, asset_id uuid, expected_revision integer
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  asset_row public.assets;
  campaign public.campaigns;
  all_approved boolean;
begin
  if not exists (select 1 from public.profiles where id = actor and role = 'marketing') then
    raise exception 'Marketing required' using errcode = '42501';
  end if;

  select * into asset_row from public.assets where id = asset_id for update;
  if not found or asset_row.revision is distinct from expected_revision then
    raise exception 'Refresh the asset' using errcode = '40001';
  end if;

  select * into campaign from public.campaigns where id = asset_row.campaign_id for update;
  if not found or campaign.status not in ('in_review', 'ready_to_launch') then
    raise exception 'Campaign is locked' using errcode = '40001';
  end if;

  update public.assets
     set approved_by = actor,
         approved_at = now()
   where id = asset_id
   returning * into asset_row;

  select
    not exists (
      select 1 from public.recommendations r
       where r.campaign_id = campaign.id and r.selected
         and not exists (
           select 1 from public.assets a
            where a.campaign_id = campaign.id
              and a.kind = 'ad'
              and a.channel = r.channel
              and a.approved_by is not null
              and a.approved_at is not null
         )
    )
    and exists (
      select 1 from public.assets a
       where a.campaign_id = campaign.id
         and a.kind = 'landing_page'
         and a.approved_by is not null
         and a.approved_at is not null
    )
    and exists (
      select 1 from public.assets a
       where a.campaign_id = campaign.id
         and a.kind = 'registration_form'
         and a.approved_by is not null
         and a.approved_at is not null
    )
  into all_approved;

  update public.campaigns
     set status = case when all_approved then 'ready_to_launch' else 'in_review' end,
         version = version + 1
   where id = campaign.id
   returning * into campaign;

  insert into public.audit_logs(campaign_id, user_id, action, entity_id, metadata)
  values (
    campaign.id,
    actor,
    'asset.approve',
    asset_row.id,
    jsonb_build_object(
      'kind', asset_row.kind,
      'channel', asset_row.channel,
      'revision', asset_row.revision,
      'campaign_status', campaign.status
    )
  );

  return campaign.status;
end $$;

create or replace function public.launch_campaign(
  actor uuid, target uuid, expected_version integer
) returns timestamptz language plpgsql security invoker set search_path = '' as $$
declare
  campaign public.campaigns;
  launched_ts timestamptz := now();
  snapshot_json jsonb;
  total_spend bigint;
  total_est integer;
begin
  if not exists (select 1 from public.profiles where id = actor and role = 'marketing') then
    raise exception 'Marketing required' using errcode = '42501';
  end if;

  select * into campaign from public.campaigns where id = target for update;
  if not found then
    raise exception 'Campaign not found' using errcode = '40001';
  end if;

  if campaign.status = 'launched' or exists (select 1 from public.launches where campaign_id = target) then
    raise exception 'Campaign already launched' using errcode = '23505';
  end if;

  if campaign.version is distinct from expected_version or campaign.status <> 'ready_to_launch' then
    raise exception 'Campaign is not ready to launch' using errcode = '40001';
  end if;

  if campaign.event_at <= now() then
    raise exception 'Event date must be in the future';
  end if;

  -- Recheck strategy invariants
  if (
    select count(*) = 0
        or sum(budget_cents) > campaign.budget_cents
        or bool_or(cost_per_registration_cents is not null and budget_cents = 0)
      from public.recommendations
     where campaign_id = target and selected
  ) then
    raise exception 'Invalid channel strategy';
  end if;

  -- Recheck expected asset set and approvals
  if exists (
    select 1 from public.recommendations r
     where r.campaign_id = target and r.selected
       and not exists (
         select 1 from public.assets a
          where a.campaign_id = target
            and a.kind = 'ad'
            and a.channel = r.channel
            and a.approved_by is not null
            and a.approved_at is not null
       )
  ) or exists (
    select 1 from public.assets a
     where a.campaign_id = target
       and a.kind = 'ad'
       and not exists (
         select 1 from public.recommendations r
          where r.campaign_id = target and r.selected and r.channel = a.channel
       )
  ) or (
    select count(*) from public.assets a
     where a.campaign_id = target
       and a.kind in ('landing_page', 'registration_form')
       and a.approved_by is not null
       and a.approved_at is not null
  ) <> 2 then
    raise exception 'All required assets must be approved before launch';
  end if;

  select coalesce(sum(budget_cents), 0), coalesce(sum(estimated_registrations), 0)
    into total_spend, total_est
    from public.recommendations
   where campaign_id = target and selected;

  snapshot_json := jsonb_build_object(
    'campaign', jsonb_build_object(
      'id', campaign.id,
      'title', campaign.title,
      'program', campaign.program,
      'event_type', campaign.event_type,
      'event_at', campaign.event_at,
      'audience', campaign.audience,
      'goal', campaign.goal,
      'budget_cents', campaign.budget_cents
    ),
    'total_spend_cents', total_spend,
    'total_estimated_registrations', total_est,
    'recommendations', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'channel', r.channel,
        'budget_cents', r.budget_cents,
        'estimated_registrations', r.estimated_registrations
      ) order by r.channel), '[]'::jsonb)
        from public.recommendations r
       where r.campaign_id = target and r.selected
    ),
    'assets', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id,
        'kind', a.kind,
        'channel', a.channel,
        'revision', a.revision,
        'approved_at', a.approved_at,
        'content', a.content
      ) order by a.kind, a.channel), '[]'::jsonb)
        from public.assets a
       where a.campaign_id = target
    )
  );

  insert into public.launches(campaign_id, launched_by, launched_at, snapshot)
  values (target, actor, launched_ts, snapshot_json);

  update public.campaigns
     set status = 'launched',
         version = version + 1
   where id = target
   returning * into campaign;

  insert into public.audit_logs(campaign_id, user_id, action, entity_id, metadata)
  values (
    campaign.id,
    actor,
    'campaign.launch',
    campaign.id,
    jsonb_build_object('version', campaign.version, 'launched_at', launched_ts)
  );

  return launched_ts;
end $$;

revoke all on function public.reopen_campaign_plan from public, anon, authenticated;
grant execute on function public.reopen_campaign_plan to service_role;

revoke all on function public.generate_campaign_assets from public, anon, authenticated;
grant execute on function public.generate_campaign_assets to service_role;

revoke all on function public.save_campaign_asset from public, anon, authenticated;
grant execute on function public.save_campaign_asset to service_role;

revoke all on function public.approve_campaign_asset from public, anon, authenticated;
grant execute on function public.approve_campaign_asset to service_role;

revoke all on function public.launch_campaign from public, anon, authenticated;
grant execute on function public.launch_campaign to service_role;
