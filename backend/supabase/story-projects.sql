create function private.story_number(v jsonb,low numeric,high numeric) returns boolean
language sql immutable set search_path='' as $$ select case when jsonb_typeof(v)='number' then (v::text)::numeric between low and high else false end $$;
create function private.valid_story_document(doc jsonb,owner_id uuid,project_id uuid) returns boolean
language plpgsql immutable set search_path='' as $$
declare p jsonb;l jsonb;photo jsonb;
begin
 if jsonb_typeof(doc) is distinct from 'object' or length(doc::text)>600000 or doc->>'version' is distinct from '1'
 or jsonb_typeof(doc->'pages') is distinct from 'array' then return false;end if;
 if jsonb_array_length(doc->'pages') not between 1 and 10 then return false;end if;
 for p in select value from jsonb_array_elements(doc->'pages') loop
  if jsonb_typeof(p) is distinct from 'object' or coalesce(p->>'id','') !~ '^[a-f0-9-]{36}$'
   or coalesce(p->>'background','') !~ '^#[a-fA-F0-9]{6}$'
   or jsonb_typeof(p->'layers') is distinct from 'array' then return false;end if;
  if jsonb_array_length(p->'layers')>12 then return false;end if;
  if jsonb_typeof(p->'thumb') is distinct from 'string' or length(p->>'thumb')>40000
   or ((p->>'thumb')<>'' and (p->>'thumb') !~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+={0,2}$') then return false;end if;
  photo:=p->'photo';
  if photo is null then return false;end if;
  if photo<>'null'::jsonb then
   if jsonb_typeof(photo) is distinct from 'object'
    or coalesce(photo->>'path','') !~ ('^'||owner_id||'/'||project_id||'/[a-f0-9-]{36}\.jpg$')
    or not private.story_number(photo->'x',0,1) or not private.story_number(photo->'y',0,1)
    or not private.story_number(photo->'zoom',1,3) then return false;end if;
  end if;
  for l in select value from jsonb_array_elements(p->'layers') loop
   if jsonb_typeof(l) is distinct from 'object' or coalesce(l->>'id','') !~ '^[a-f0-9-]{36}$'
    or not private.story_number(l->'x',0,1) or not private.story_number(l->'y',0,1)
    or not private.story_number(l->'w',0.1,1.5) or not private.story_number(l->'rotation',-180,180) then return false;end if;
   if l->>'type'='text' then
    if jsonb_typeof(l->'text') is distinct from 'string' or length(l->>'text') not between 1 and 1800
     or coalesce(l->>'font','') not in ('serif','italic','sans','bold')
     or coalesce(l->>'color','') !~ '^#[a-fA-F0-9]{6}$' or coalesce(l->>'align','') not in ('left','center','right')
     or not private.story_number(l->'size',24,140) then return false;end if;
   elsif l->>'type'='sticker' then
    if coalesce(l->>'sticker_id','') !~ '^[a-f0-9-]{36}$' or (l->'color' is distinct from 'null'::jsonb and coalesce(l->>'color','') !~ '^#[a-fA-F0-9]{6}$') then return false;end if;
   else return false;end if;
  end loop;
 end loop;
 return true;
end $$;
revoke all on function private.story_number(jsonb,numeric,numeric),private.valid_story_document(jsonb,uuid,uuid) from public,anon;
grant execute on function private.story_number(jsonb,numeric,numeric),private.valid_story_document(jsonb,uuid,uuid) to authenticated,service_role;
create table public.story_projects(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 100),
 document jsonb not null check(private.valid_story_document(document,user_id,id)),
 page_count integer generated always as (case when jsonb_typeof(document->'pages')='array' then jsonb_array_length(document->'pages') else 0 end) stored,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index story_projects_owner_recent on public.story_projects(user_id,updated_at desc,id);
alter table public.story_projects enable row level security;
revoke all on public.story_projects from public,anon,authenticated;
grant select,insert,update,delete on public.story_projects to authenticated;
grant all on public.story_projects to service_role;
create policy story_projects_read on public.story_projects for select to authenticated using(user_id=(select auth.uid()));
create policy story_projects_insert on public.story_projects for insert to authenticated with check(user_id=(select auth.uid()));
create policy story_projects_update on public.story_projects for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy story_projects_delete on public.story_projects for delete to authenticated using(user_id=(select auth.uid()));
create trigger story_projects_touch before update on public.story_projects for each row execute function private.touch_updated_at();
create function private.story_owner_live() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from auth.users where id=(select auth.uid()) and not is_anonymous) $$;
revoke all on function private.story_owner_live() from public,anon;
grant execute on function private.story_owner_live() to authenticated,service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('story-photos','story-photos',false,2097152,array['image/jpeg']);
create policy story_photos_read on storage.objects for select to authenticated using(bucket_id='story-photos' and (storage.foldername(name))[1]=(select auth.uid())::text and (select private.story_owner_live()));
create policy story_photos_insert on storage.objects for insert to authenticated with check(bucket_id='story-photos' and name ~ ('^'||(select auth.uid())||'/[a-f0-9-]{36}/[a-f0-9-]{36}\.jpg$') and (select private.story_owner_live()));
create policy story_photos_delete on storage.objects for delete to authenticated using(bucket_id='story-photos' and (storage.foldername(name))[1]=(select auth.uid())::text and (select private.story_owner_live()));
