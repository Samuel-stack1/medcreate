-- Limits are enforced on direct API calls as well as browser actions.
create table private.account_write_windows (
 user_id uuid primary key references auth.users(id) on delete cascade,
 started_at timestamptz not null default clock_timestamp(),
 writes integer not null default 0
);
alter table private.account_write_windows enable row level security;
revoke all on private.account_write_windows from public,anon,authenticated;

create function private.guard_account_write() returns void
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid := auth.uid(); n integer;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and not is_anonymous)
 then raise exception using errcode='42501',message='account_required'; end if;
 if not (private.is_catalog_admin() or private.has_catalog_access())
 then raise exception using errcode='42501',message='active_access_required'; end if;
 insert into private.account_write_windows(user_id,writes) values(uid,1)
 on conflict(user_id) do update set
 writes=case when private.account_write_windows.started_at < clock_timestamp()-interval '1 minute' then 1 else private.account_write_windows.writes+1 end,
 started_at=case when private.account_write_windows.started_at < clock_timestamp()-interval '1 minute' then clock_timestamp() else private.account_write_windows.started_at end
 returning writes into n;
 if n>120 then raise sqlstate 'PGRST' using message='{"code":"account_rate_limit","message":"Aguarde um minuto antes de tentar novamente.","details":null,"hint":null}',detail='{"status":429,"headers":{"Retry-After":"60"}}'; end if;
end $$;
revoke all on function private.guard_account_write() from public,anon,authenticated;

create function private.check_account_quota() returns trigger
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=auth.uid(); total bigint; maximum integer; key_name text;
begin
 -- Trusted maintenance and billing bypass these user-facing limits.
 if current_setting('role',true) is distinct from 'authenticated' then return new; end if;
 if new.user_id is distinct from uid then raise exception using errcode='42501',message='owner_mismatch';end if;
 perform private.guard_account_write();
 if tg_op='INSERT' and tg_table_name<>'account_profiles' then
 maximum:=case tg_table_name when 'account_creations' then 200 when 'story_projects' then 100 when 'content_plans' then 1000 when 'collection_favorites' then 500 when 'account_imports' then 20 else 1 end;
 key_name:=case tg_table_name when 'collection_favorites' then 'slug' when 'account_imports' then 'device_id' else 'id' end;
 execute format('select count(*) from %I.%I t where user_id=$1 and (to_jsonb(t)->>$2) is distinct from $3',tg_table_schema,tg_table_name)
 into total using uid,key_name,to_jsonb(new)->>key_name;
 if total>=maximum then raise exception using errcode='P0001',message='account_quota_exceeded';end if;
 end if;
 if tg_table_name='account_creations' then
 select coalesce(sum(octet_length(creation::text)),0) into total from public.account_creations where user_id=uid and id<>new.id;
 if total+octet_length(new.creation::text)>104857600 then raise exception using errcode='P0001',message='account_quota_exceeded';end if;
 end if;
 return new;
end $$;
revoke all on function private.check_account_quota() from public,anon,authenticated;
do $$declare t text;begin
 foreach t in array array['account_creations','story_projects','content_plans','account_profiles','collection_favorites','account_imports'] loop
 execute format('create trigger account_write_guard before insert or update on public.%I for each row execute function private.check_account_quota()',t);
 end loop;
end $$;

-- Restrictive policy composes with the existing ownership and file-name policies.
-- Do not modify Supabase-managed storage tables or add triggers to them.
create function private.story_upload_allowed() returns boolean
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=auth.uid(); total bigint; bytes bigint;
begin
 perform private.guard_account_write();
 select count(*),coalesce(sum(coalesce((metadata->>'size')::bigint,2097152)),0)
 into total,bytes from storage.objects
 where bucket_id='story-photos' and name like uid::text||'/%';
 -- Reserve the maximum accepted file size to avoid trusting client metadata.
 if total>=200 or bytes+2097152>209715200 then raise exception using errcode='P0001',message='account_quota_exceeded';end if;
 return true;
end $$;
revoke all on function private.story_upload_allowed() from public,anon;
grant execute on function private.story_upload_allowed() to authenticated;
create policy story_photos_quota on storage.objects as restrictive for insert to authenticated
with check(bucket_id<>'story-photos' or private.story_upload_allowed());
