-- Personal data is owned by the Auth user and removed with the account.
create table public.account_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 name text not null default '' check(length(name)<=50),
 specialty text not null default '' check(length(specialty)<=60),
 updated_at timestamptz not null default now()
);
create table public.account_creations (
 user_id uuid not null references auth.users(id) on delete cascade,
 id text not null check(id ~ '^[a-zA-Z0-9-]{1,64}$'),
 creation jsonb not null check (
   jsonb_typeof(creation)='object'
   and jsonb_typeof(creation->'text')='string' and length(creation->>'text')<=1000
   and creation->>'font' in ('serif','italic','sans','bold')
   and creation->>'color' ~ '^#[0-9a-fA-F]{6}$'
   and (creation->>'size')::integer between 32 and 100
   and jsonb_typeof(creation->'outline')='boolean'
   and creation->>'image' ~ '^data:image/png;base64,[A-Za-z0-9+/]+={0,2}$'
   and length(creation->>'image')<=2097152
   and creation ?& array['text','font','color','size','outline','image']
 ),
 created_at timestamptz not null default now(),
 primary key(user_id,id)
);
create index account_creations_recent_idx on public.account_creations(user_id,created_at desc,id);
create table public.collection_favorites (
 user_id uuid not null references auth.users(id) on delete cascade,
 slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=100),
 created_at timestamptz not null default now(),
 primary key(user_id,slug)
);
create table public.account_imports (
 user_id uuid not null references auth.users(id) on delete cascade,
 device_id uuid not null,
 created_at timestamptz not null default now(),
 primary key(user_id,device_id)
);

alter table public.account_profiles enable row level security;
alter table public.account_creations enable row level security;
alter table public.collection_favorites enable row level security;
alter table public.account_imports enable row level security;
revoke all on public.account_profiles,public.account_creations,public.collection_favorites,public.account_imports from public,anon,authenticated;
grant select,insert,update on public.account_profiles to authenticated;
grant select,insert,delete on public.account_creations,public.collection_favorites to authenticated;
grant select,insert on public.account_imports to authenticated;
grant all on public.account_profiles,public.account_creations,public.collection_favorites,public.account_imports to service_role;

create policy profile_read on public.account_profiles for select to authenticated using(user_id=(select auth.uid()));
create policy profile_insert on public.account_profiles for insert to authenticated with check(user_id=(select auth.uid()));
create policy profile_update on public.account_profiles for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy creation_read on public.account_creations for select to authenticated using(user_id=(select auth.uid()));
create policy creation_insert on public.account_creations for insert to authenticated with check(user_id=(select auth.uid()));
create policy creation_delete on public.account_creations for delete to authenticated using(user_id=(select auth.uid()));
create policy collection_favorite_read on public.collection_favorites for select to authenticated using(user_id=(select auth.uid()));
create policy collection_favorite_insert on public.collection_favorites for insert to authenticated with check(user_id=(select auth.uid()));
create policy collection_favorite_delete on public.collection_favorites for delete to authenticated using(user_id=(select auth.uid()));
create policy import_read on public.account_imports for select to authenticated using(user_id=(select auth.uid()));
create policy import_insert on public.account_imports for insert to authenticated with check(user_id=(select auth.uid()));

create function public.import_local_library(p_device_id uuid,p_profile jsonb,p_creations jsonb,p_favorites jsonb) returns void
language plpgsql security invoker set search_path=''
as $$
declare uid uuid:=(select auth.uid());
begin
 if uid is null then raise exception 'Sign in required' using errcode='42501'; end if;
 if jsonb_typeof(p_creations) is distinct from 'array' or jsonb_typeof(p_favorites) is distinct from 'array'
    or jsonb_array_length(p_creations)>10000 or jsonb_array_length(p_favorites)>10000 then
   raise exception 'Invalid local library' using errcode='22023';
 end if;
 insert into public.account_imports(user_id,device_id) values(uid,p_device_id) on conflict do nothing;
 if not found then return; end if;
 if p_profile is not null then
   insert into public.account_profiles(user_id,name,specialty)
   values(uid,coalesce(p_profile->>'name',''),coalesce(p_profile->>'specialty','')) on conflict do nothing;
 end if;
 insert into public.account_creations(user_id,id,creation)
 select uid,c->>'id',c-'id' from jsonb_array_elements(p_creations) c on conflict do nothing;
 insert into public.collection_favorites(user_id,slug)
 select uid,value from jsonb_array_elements_text(p_favorites) on conflict do nothing;
end
$$;
revoke all on function public.import_local_library(uuid,jsonb,jsonb,jsonb) from public,anon;
grant execute on function public.import_local_library(uuid,jsonb,jsonb,jsonb) to authenticated;
-- Expose only the current account's subscription summary.
-- Hubla remains optional until the billing integration is configured.
create function private.account_subscription() returns jsonb
language plpgsql stable security definer set search_path=''
as $$
declare summary jsonb; access_end timestamptz;
begin
 if (select auth.uid()) is null then return '{}'::jsonb; end if;
 if pg_catalog.to_regprocedure('private.hubla_access()') is not null then
   execute 'select private.hubla_access()' into summary;
   if coalesce(summary,'{}'::jsonb)<>'{}'::jsonb then return summary; end if;
 end if;
 select expires_at into access_end from private.catalog_access where user_id=(select auth.uid());
 if not found then return '{}'::jsonb; end if;
 return jsonb_build_object('status',case when access_end is null or access_end>now() then 'active' else 'expired' end,
   'ends_at',access_end,'source','manual');
end
$$;
revoke all on function private.account_subscription() from public,anon;
grant execute on function private.account_subscription() to authenticated,service_role;

create or replace function public.catalog_session() returns jsonb
language sql stable security invoker set search_path=''
as $$ select jsonb_build_object('is_admin',private.is_catalog_admin(),
 'has_access',private.has_catalog_access(),'subscription',private.account_subscription()) $$;
