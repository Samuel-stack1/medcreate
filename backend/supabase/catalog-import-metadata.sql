alter table public.stickers
 add column source_filename text,
 add column source_path text unique,
 add column prepared_sha256 text check (prepared_sha256 ~ '^[0-9a-f]{64}$'),
 add column import_batch text,
 add column review_note text not null default '',
 add column review_required boolean not null default false,
 add constraint publication_requires_review check(status<>'published' or not review_required);
create index stickers_import_batch_idx on public.stickers(import_batch) where import_batch is not null;
create table private.catalog_admin_emails (
 email text primary key check(email=lower(btrim(email))),
 created_at timestamptz not null default now()
);
alter table private.catalog_admin_emails enable row level security;
revoke all on private.catalog_admin_emails from public,anon,authenticated;
grant all on private.catalog_admin_emails to service_role;
insert into private.catalog_admin_emails(email) values ('samuesotero664@gmail.com');
create or replace function private.is_catalog_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
 select (select auth.uid()) is not null and (
 exists(select 1 from private.catalog_admins a where a.user_id=(select auth.uid()))
 or exists(select 1 from auth.users u join private.catalog_admin_emails a
 on a.email=lower(u.email)
 where u.id=(select auth.uid()) and u.email_confirmed_at is not null
 and coalesce(u.is_anonymous,false)=false)
 )
$$;
revoke all on function private.is_catalog_admin() from public;
grant execute on function private.is_catalog_admin() to anon,authenticated,service_role;
