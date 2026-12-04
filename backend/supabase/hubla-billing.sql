-- Hubla events contain personal data. Keep only the fields needed for access.
create table private.hubla_events (
  id text primary key,
  received_at timestamptz not null default now()
);
create table private.hubla_subscriptions (
  id text primary key,
  version bigint not null,
  auto_renew boolean not null,
  deactivated_at timestamptz
);
create table private.hubla_invoices (
  id text primary key,
  subscription_id text not null,
  email text not null,
  months integer not null check (months in (1,12)),
  version bigint not null,
  status text not null check (status in ('paid','refunded','chargeback','overdue','canceled')),
  changed_at timestamptz not null,
  paid_at timestamptz,
  starts_at timestamptz,
  ends_at timestamptz
);
create index hubla_invoices_email_idx on private.hubla_invoices(email, ends_at desc);
create table private.hubla_invites (
  email text primary key,
  claim_id uuid,
  claimed_until timestamptz,
  sent_at timestamptz
);
alter table private.hubla_events enable row level security;
alter table private.hubla_subscriptions enable row level security;
alter table private.hubla_invoices enable row level security;
alter table private.hubla_invites enable row level security;
revoke all on private.hubla_events,private.hubla_subscriptions,private.hubla_invoices,private.hubla_invites
 from public,anon,authenticated;

create function public.hubla_record(p_event_id text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  customer_email text := p_data->>'email';
  invoice_id text := p_data->>'invoiceId';
  subscription_id text := p_data->>'subscriptionId';
  provider_version bigint := (p_data->>'version')::bigint;
  offer_months integer := (p_data->>'months')::integer;
  changed_at timestamptz := (p_data->>'changedAt')::timestamptz;
  paid_at timestamptz := (p_data->>'paidAt')::timestamptz;
  starts_at timestamptz := (p_data->>'startsAt')::timestamptz;
  payment_status text := p_data->>'status';
  invite_claim uuid;
begin
  insert into private.hubla_events(id) values (p_event_id) on conflict do nothing;
  if found then
    if invoice_id is null then
      insert into private.hubla_subscriptions as s (id,version,auto_renew,deactivated_at)
      values (subscription_id,provider_version,(p_data->>'autoRenew')::boolean,(p_data->>'deactivatedAt')::timestamptz)
      on conflict (id) do update set version=excluded.version,auto_renew=excluded.auto_renew,
       deactivated_at=excluded.deactivated_at
      where s.version < excluded.version;
    else
      insert into private.hubla_invoices as i
        (id,subscription_id,email,months,version,status,changed_at,paid_at,starts_at,ends_at)
      values (invoice_id,subscription_id,customer_email,offer_months,provider_version,payment_status,
        changed_at,paid_at,starts_at,
        ((starts_at at time zone 'UTC') + pg_catalog.make_interval(months => offer_months)) at time zone 'UTC')
      on conflict (id) do update set version=excluded.version,status=excluded.status,changed_at=excluded.changed_at,
        paid_at=coalesce(excluded.paid_at,i.paid_at),starts_at=coalesce(excluded.starts_at,i.starts_at),
        ends_at=coalesce(excluded.ends_at,i.ends_at)
      where i.email=excluded.email and i.subscription_id=excluded.subscription_id and i.months=excluded.months
      and (i.version < excluded.version or (i.version=excluded.version and
          excluded.status in ('refunded','chargeback','canceled') and i.status='paid'));
    end if;
  end if;

  if payment_status is distinct from 'paid' or not exists(
    select 1 from private.hubla_invoices i left join private.hubla_subscriptions s on s.id=i.subscription_id
    where i.id=invoice_id and i.email=customer_email and i.status='paid' and i.ends_at>now()
    and (s.deactivated_at is null or s.deactivated_at<i.paid_at)
  ) or exists(select 1 from auth.users u where lower(u.email)=customer_email
                and u.email_confirmed_at is not null and coalesce(u.encrypted_password,'')<>'') then
    return jsonb_build_object('invite','skip');
  end if;

  insert into private.hubla_invites as n (email,claim_id,claimed_until)
  values(customer_email,gen_random_uuid(),now()+interval '25 seconds')
  on conflict(email) do update set claim_id=excluded.claim_id,claimed_until=excluded.claimed_until
  where n.sent_at is null and (n.claimed_until is null or n.claimed_until<now())
  returning claim_id into invite_claim;
  if invite_claim is not null then
    return jsonb_build_object('invite','send','claim',invite_claim);
  end if;
  return jsonb_build_object('invite',case when exists (
    select 1 from private.hubla_invites where email=customer_email and sent_at is not null
  ) then 'skip' else 'busy' end);
end
$$;

create function public.hubla_finish_invite(p_email text,p_claim uuid,p_sent boolean) returns void
language sql security definer set search_path = ''
as $$
  update private.hubla_invites set claim_id=null,claimed_until=null,sent_at=case when p_sent then now() end
  where email=p_email and claim_id=p_claim;
$$;

revoke all on function public.hubla_record(text,jsonb),public.hubla_finish_invite(text,uuid,boolean)
  from public,anon,authenticated;
grant execute on function public.hubla_record(text,jsonb),public.hubla_finish_invite(text,uuid,boolean) to service_role;

create function private.hubla_access() returns jsonb
language sql stable security definer set search_path = ''
as $$
 select coalesce((
  select jsonb_build_object(
    'status', case
      when i.status='paid' and i.starts_at<=now() and i.ends_at>now()
           and (s.deactivated_at is null or s.deactivated_at<i.paid_at)
        then case when s.auto_renew=false then 'ending' else 'active' end
      when i.status in ('refunded','chargeback') then 'refunded'
      when i.status='overdue' then 'overdue'
      when i.status='canceled' or s.deactivated_at>=i.paid_at then 'canceled'
      when i.starts_at>now() then 'scheduled'
      else 'expired'
    end,
    'months', i.months, 'ends_at', i.ends_at
  )
  from auth.users u join private.hubla_invoices i on i.email=lower(u.email)
  left join private.hubla_subscriptions s on s.id=i.subscription_id
  where u.id=(select auth.uid()) and u.email_confirmed_at is not null
    and coalesce(u.encrypted_password,'')<>'' and not coalesce(u.is_anonymous,false)
  order by (
    i.status='paid' and i.starts_at<=now() and i.ends_at>now()
    and (s.deactivated_at is null or s.deactivated_at<i.paid_at)
  ) desc nulls last,
  case when i.status='paid' and i.starts_at<=now() and i.ends_at>now()
    and (s.deactivated_at is null or s.deactivated_at<i.paid_at) then i.ends_at end desc nulls last,
  i.changed_at desc,i.id
  limit 1
 ),'{}'::jsonb)
$$;
revoke all on function private.hubla_access() from public,anon;
grant execute on function private.hubla_access() to authenticated,service_role;

create or replace function private.has_catalog_access() returns boolean
language sql stable security definer set search_path = ''
as $$ select (select auth.uid()) is not null and (
 exists(select 1 from private.catalog_access a
   where a.user_id=(select auth.uid()) and (a.expires_at is null or a.expires_at>now()))
 or coalesce((select private.hubla_access()->>'status') in ('active','ending'),false)
) $$;

create or replace function public.catalog_session() returns jsonb
language sql stable security invoker set search_path = ''
as $$ select jsonb_build_object('is_admin',private.is_catalog_admin(),
 'has_access',private.has_catalog_access(),'subscription',private.hubla_access()) $$;
