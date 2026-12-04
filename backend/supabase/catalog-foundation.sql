-- Studio Med: catalogue foundation. Remote migration is applied through Supabase MCP.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create table private.catalog_admins (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table private.catalog_access (
 user_id uuid primary key references auth.users(id) on delete cascade,
 expires_at timestamptz,
 created_at timestamptz not null default now()
);
alter table private.catalog_admins enable row level security;
alter table private.catalog_access enable row level security;
revoke all on private.catalog_admins, private.catalog_access from public, anon, authenticated;
grant all on private.catalog_admins, private.catalog_access to service_role;

-- Definer is limited to internal membership lookups, never user-controlled JWT metadata.
create function private.is_catalog_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select (select auth.uid()) is not null
 and exists(select 1 from private.catalog_admins a where a.user_id=(select auth.uid())) $$;
create function private.has_catalog_access() returns boolean
language sql stable security definer set search_path = ''
as $$ select (select auth.uid()) is not null
 and exists(select 1 from private.catalog_access a
 where a.user_id=(select auth.uid()) and (a.expires_at is null or a.expires_at>now())) $$;
revoke all on function private.is_catalog_admin(), private.has_catalog_access() from public;
grant execute on function private.is_catalog_admin() to anon, authenticated, service_role;
grant execute on function private.has_catalog_access() to authenticated, service_role;

create function private.touch_updated_at() returns trigger
language plpgsql security invoker set search_path = ''
as $$ begin new.updated_at=now(); return new; end $$;
revoke all on function private.touch_updated_at() from public;

create table public.collections (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 title text not null check(length(btrim(title)) between 1 and 140),
 description text not null default '',
 cover_path text,
 sort_order integer not null default 0 check(sort_order>=0),
 status text not null default 'draft' check(status in ('draft','published','archived')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.stickers (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(btrim(title)) between 1 and 140),
 description text not null default '',
 tags text[] not null default '{}',
 original_path text unique,
 preview_path text unique,
 width_px integer check(width_px between 1 and 20000),
 height_px integer check(height_px between 1 and 20000),
 file_size_bytes bigint check(file_size_bytes>0 and file_size_bytes<=26214400),
 source_sha256 text unique check(source_sha256 ~ '^[0-9a-f]{64}$'),
 access_level text not null default 'subscriber' check(access_level in ('free','subscriber')),
 status text not null default 'draft' check(status in ('draft','published','archived')),
 search_document tsvector generated always as (
  to_tsvector('pg_catalog.portuguese'::regconfig, title || ' ' || description)
 ) stored,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint published_sticker_has_assets check (
  status<>'published' or (original_path is not null and preview_path is not null
  and width_px is not null and height_px is not null and file_size_bytes is not null
  and source_sha256 is not null)
 )
);
create table public.collection_stickers (
 collection_id uuid not null references public.collections(id) on delete cascade,
 sticker_id uuid not null references public.stickers(id) on delete cascade,
 sort_order integer not null default 0 check(sort_order>=0),
 primary key(collection_id,sticker_id)
);
create table public.sticker_favorites (
 user_id uuid not null references auth.users(id) on delete cascade,
 sticker_id uuid not null references public.stickers(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,sticker_id)
);

create index collections_published_order_idx on public.collections(sort_order,id) where status='published';
create index stickers_published_recent_idx on public.stickers(created_at desc,id) where status='published';
create index stickers_search_idx on public.stickers using gin(search_document);
create index stickers_tags_idx on public.stickers using gin(tags);
create index collection_stickers_reverse_idx on public.collection_stickers(sticker_id);
create index collection_stickers_order_idx on public.collection_stickers(collection_id,sort_order,sticker_id);
create index sticker_favorites_sticker_idx on public.sticker_favorites(sticker_id);
create trigger collections_updated_at before update on public.collections
 for each row execute function private.touch_updated_at();
create trigger stickers_updated_at before update on public.stickers
 for each row execute function private.touch_updated_at();

alter table public.collections enable row level security;
alter table public.stickers enable row level security;
alter table public.collection_stickers enable row level security;
alter table public.sticker_favorites enable row level security;
revoke all on public.collections, public.stickers, public.collection_stickers, public.sticker_favorites from public, anon, authenticated;
grant select on public.collections, public.stickers, public.collection_stickers to anon, authenticated;
grant insert,update,delete on public.collections,public.stickers,public.collection_stickers to authenticated;
grant select,insert,delete on public.sticker_favorites to authenticated;
grant all on public.collections,public.stickers,public.collection_stickers,public.sticker_favorites to service_role;

create policy collections_read on public.collections for select to anon,authenticated
 using(status='published' or (select private.is_catalog_admin()));
create policy stickers_read on public.stickers for select to anon,authenticated
 using(status='published' or (select private.is_catalog_admin()));
create policy collection_stickers_read on public.collection_stickers for select to anon,authenticated
 using((select private.is_catalog_admin()) or (
 exists(select 1 from public.collections c where c.id=collection_id and c.status='published')
 and exists(select 1 from public.stickers s where s.id=sticker_id and s.status='published')));
do $$ declare t text; begin
 foreach t in array array['collections','stickers','collection_stickers'] loop
 execute format('create policy %I on public.%I for insert to authenticated with check ((select private.is_catalog_admin()))',t||'_admin_insert',t);
 execute format('create policy %I on public.%I for update to authenticated using ((select private.is_catalog_admin())) with check ((select private.is_catalog_admin()))',t||'_admin_update',t);
 execute format('create policy %I on public.%I for delete to authenticated using ((select private.is_catalog_admin()))',t||'_admin_delete',t);
 end loop;
end $$;
create policy favorites_read_own on public.sticker_favorites for select to authenticated
 using(user_id=(select auth.uid()));
create policy favorites_insert_own on public.sticker_favorites for insert to authenticated
 with check(user_id=(select auth.uid()) and exists(select 1 from public.stickers s where s.id=sticker_id and s.status='published'));
create policy favorites_delete_own on public.sticker_favorites for delete to authenticated
 using(user_id=(select auth.uid()));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values
 ('sticker-originals','sticker-originals',false,26214400,array['image/png']),
 ('sticker-previews','sticker-previews',true,2097152,array['image/png','image/webp']),
 ('collection-covers','collection-covers',true,10485760,array['image/png','image/jpeg','image/webp']);

create policy studio_assets_admin_insert on storage.objects for insert to authenticated
 with check(bucket_id in ('sticker-originals','sticker-previews','collection-covers') and (select private.is_catalog_admin()));
create policy studio_assets_admin_update on storage.objects for update to authenticated
 using(bucket_id in ('sticker-originals','sticker-previews','collection-covers') and (select private.is_catalog_admin()))
 with check(bucket_id in ('sticker-originals','sticker-previews','collection-covers') and (select private.is_catalog_admin()));
create policy studio_assets_admin_delete on storage.objects for delete to authenticated
 using(bucket_id in ('sticker-originals','sticker-previews','collection-covers') and (select private.is_catalog_admin()));
create policy studio_assets_read on storage.objects for select to authenticated
 using (
  (bucket_id in ('sticker-originals','sticker-previews','collection-covers') and (select private.is_catalog_admin()))
  or (bucket_id='sticker-originals' and exists(
   select 1 from public.stickers s
   where s.original_path=name and s.status='published'
   and (s.access_level='free' or (select private.has_catalog_access()))
  ))
 );

