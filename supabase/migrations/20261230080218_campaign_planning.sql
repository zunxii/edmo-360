-- Only the verified Next.js server calls this transaction. No browser DML grants.
grant insert, update on public.campaigns, public.recommendations to service_role;
grant insert on public.audit_logs to service_role;

create or replace function public.save_campaign_plan(
  actor uuid, target uuid, expected_version integer, operation text,
  brief jsonb, options jsonb
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  campaign public.campaigns;
  previous public.campaigns;
begin
  if not exists (select 1 from public.profiles where id=actor and role='marketing') then
    raise exception 'Marketing required' using errcode='42501';
  end if;
  if operation is null or operation not in ('create','edit','save','approve')
     or jsonb_array_length(options) is distinct from 6 then
    raise exception 'Invalid request';
  end if;
  if operation='create' then
    insert into public.campaigns(creator_id,title,event_type,program,event_at,audience,goal,budget_cents,status)
    values(actor,brief->>'title',brief->>'event_type',brief->>'program',(brief->>'event_at')::timestamptz,
      brief->>'audience',(brief->>'goal')::integer,(brief->>'budget_cents')::bigint,'recommendations_ready')
    returning * into campaign;
  else
    select * into previous from public.campaigns where id=target for update;
    if not found or previous.version is distinct from expected_version or previous.status <> 'recommendations_ready' then
      raise exception 'Refresh the campaign' using errcode='40001';
    end if;
    update public.campaigns set version=version+1,
      status=case when operation='approve' then 'in_review' else status end
      where id=target returning * into campaign;
    if operation='edit' then
      update public.campaigns set title=brief->>'title',event_type=brief->>'event_type',
        program=brief->>'program',event_at=(brief->>'event_at')::timestamptz,
        audience=brief->>'audience',goal=(brief->>'goal')::integer,budget_cents=(brief->>'budget_cents')::bigint
        where id=target returning * into campaign;
    end if;
  end if;

  insert into public.recommendations(campaign_id,channel,audience,reason,budget_cents,
    cost_per_registration_cents,estimated_registrations,selected)
  select campaign.id,r.channel,r.audience,r.reason,r.budget_cents,r.cost_per_registration_cents,
    r.estimated_registrations,r.selected
  from jsonb_to_recordset(options) as r(channel text,audience text,reason text,budget_cents bigint,
    cost_per_registration_cents integer,estimated_registrations integer,selected boolean)
  on conflict (campaign_id,channel) do update set audience=excluded.audience, reason=excluded.reason,
    budget_cents=excluded.budget_cents,cost_per_registration_cents=excluded.cost_per_registration_cents,
    estimated_registrations=excluded.estimated_registrations,selected=excluded.selected;

  if operation='approve' and (campaign.event_at <= now() or
    (select count(*)=0 or sum(budget_cents)>campaign.budget_cents
      or bool_or(cost_per_registration_cents is not null and budget_cents=0)
      from public.recommendations where campaign_id=campaign.id and selected)) then
    raise exception 'Invalid plan';
  end if;
  insert into public.audit_logs(campaign_id,user_id,action,entity_id,metadata)
    values(campaign.id,actor,'plan.'||operation,campaign.id,jsonb_build_object('version',campaign.version));
  return campaign.id;
end $$;
revoke all on function public.save_campaign_plan from public, anon, authenticated;
grant execute on function public.save_campaign_plan to service_role;
