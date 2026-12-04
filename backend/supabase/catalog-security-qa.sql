begin;
do $$
declare ua uuid:=gen_random_uuid(); ub uuid:=gen_random_uuid(); ad uuid:=gen_random_uuid();
 cp uuid:=gen_random_uuid(); cd uuid:=gen_random_uuid();
 sf uuid:=gen_random_uuid(); sp uuid:=gen_random_uuid(); sd uuid:=gen_random_uuid();
begin
 perform set_config('studio.qa.ua',ua::text,true);
 perform set_config('studio.qa.ub',ub::text,true);
 perform set_config('studio.qa.admin',ad::text,true);
 perform set_config('studio.qa.free',sf::text,true);
 perform set_config('studio.qa.paid',sp::text,true);
 perform set_config('studio.qa.published_col',cp::text,true);
 perform set_config('studio.qa.draft_col',cd::text,true);
 perform set_config('studio.qa.draft',sd::text,true);
 insert into auth.users(id,aud,role,email,raw_user_meta_data) values
 (ua,'authenticated','authenticated',ua::text||'@example.invalid','{"role":"admin","is_admin":true}'),
 (ub,'authenticated','authenticated',ub::text||'@example.invalid','{}'),
 (ad,'authenticated','authenticated',ad::text||'@example.invalid','{}');
 insert into private.catalog_admins(user_id) values(ad);
 insert into public.collections(id,slug,title,status) values
 (cp,'qa-published-'||cp,'QA published','published'),(cd,'qa-draft-'||cd,'QA draft','draft');
 insert into public.stickers(id,title,status,access_level,original_path,preview_path,width_px,height_px,file_size_bytes,source_sha256) values
 (sf,'QA free','published','free','qa/'||sf||'.png','qa/'||sf||'.webp',100,100,1000,md5(sf::text)||md5(sf::text)),
 (sp,'QA subscriber','published','subscriber','qa/'||sp||'.png','qa/'||sp||'.webp',100,100,1000,md5(sp::text)||md5(sp::text)),
 (sd,'QA draft','draft','subscriber',null,null,null,null,null,null);
 update public.stickers set source_filename='qa-private.png' where id=sd;
 insert into public.collection_stickers(collection_id,sticker_id) values(cp,sf),(cp,sp),(cp,sd);
 insert into storage.objects(bucket_id,name) values
 ('sticker-originals','qa/'||sf||'.png'),('sticker-originals','qa/'||sp||'.png');
end $$;
set local role anon;
do $$ begin
 if has_any_column_privilege('public.collections','SELECT') or
    has_any_column_privilege('public.stickers','SELECT') or
    has_any_column_privilege('public.collection_stickers','SELECT') then raise exception 'Anonymous metadata exposed'; end if;
 if has_function_privilege('public.catalog_admin_filenames()','EXECUTE') then raise exception 'Anonymous admin RPC exposed'; end if;
 if private.is_catalog_admin() then raise exception 'Anon became admin'; end if;
 begin insert into public.collections(slug,title) values('qa-blocked','Blocked'); raise exception 'Anon write allowed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('studio.qa.ua'),true);
set local role authenticated;
do $$ begin
 if private.is_catalog_admin() then raise exception 'User metadata escalated admin'; end if;
 if private.has_catalog_access() then raise exception 'New user gained subscriber access'; end if;
 if exists(select id from public.stickers where id in (current_setting('studio.qa.paid')::uuid,current_setting('studio.qa.draft')::uuid)) then
 raise exception 'Account without access can read paid content or drafts'; end if;
 if exists(select id from public.collections where id=current_setting('studio.qa.published_col')::uuid) then raise exception 'Account without access can read catalog collections'; end if;
 if not exists(select name from storage.objects where bucket_id='sticker-originals' and name='qa/'||current_setting('studio.qa.free')||'.png') or
    exists(select name from storage.objects where bucket_id='sticker-originals' and name='qa/'||current_setting('studio.qa.paid')||'.png') then
 raise exception 'Free and paid original permissions incorrect'; end if;
 begin insert into public.collections(slug,title) values('qa-blocked','Blocked'); raise exception 'Ordinary user wrote catalogue';
 exception when insufficient_privilege then null; end;
 begin insert into private.catalog_admins(user_id) values((select auth.uid())); raise exception 'Ordinary user self-promoted';
 exception when insufficient_privilege then null; end;
 insert into public.sticker_favorites(user_id,sticker_id) values((select auth.uid()),current_setting('studio.qa.free')::uuid);
 if (select count(*) from public.sticker_favorites)<>1 then raise exception 'Own favorite missing'; end if;
 begin insert into public.sticker_favorites(user_id,sticker_id) values(current_setting('studio.qa.ub')::uuid,current_setting('studio.qa.free')::uuid);
 raise exception 'Other user favorite write allowed'; exception when insufficient_privilege then null; end;
 begin insert into public.sticker_favorites(user_id,sticker_id) values((select auth.uid()),current_setting('studio.qa.draft')::uuid);
 raise exception 'Draft favoriting allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('studio.qa.ub'),true);
set local role authenticated;
do $$ begin
 if (select count(*) from public.sticker_favorites)<>0 then raise exception 'Favorites crossed users'; end if;
 delete from public.sticker_favorites;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('studio.qa.ua'),true);
insert into private.catalog_access(user_id,expires_at) values(current_setting('studio.qa.ua')::uuid,now()+interval '1 hour');
set local role authenticated;
do $$ begin
 if not private.has_catalog_access() then raise exception 'Valid access not recognized'; end if;
 if not exists(select id from public.stickers where id=current_setting('studio.qa.paid')::uuid)
 or exists(select id from public.stickers where id=current_setting('studio.qa.draft')::uuid)
 or exists(select id from public.collections where id=current_setting('studio.qa.draft_col')::uuid)
 or exists(select sticker_id from public.collection_stickers where sticker_id=current_setting('studio.qa.draft')::uuid)
 then raise exception 'Subscriber catalogue visibility incorrect'; end if;
 if has_column_privilege('public.stickers','source_filename','SELECT') or has_column_privilege('public.stickers','source_sha256','SELECT')
 or exists(select id from public.catalog_admin_filenames()) then raise exception 'Internal source metadata exposed'; end if;
 if not exists(select name from storage.objects where bucket_id='sticker-originals' and name='qa/'||current_setting('studio.qa.paid')||'.png')
 then raise exception 'Subscriber cannot download original'; end if;
 if (select count(*) from public.sticker_favorites)<>1 then raise exception 'Other user deleted favorite'; end if;
end $$;
reset role;
update private.catalog_access set expires_at=now()-interval '1 second' where user_id=current_setting('studio.qa.ua')::uuid;
set local role authenticated;
do $$ begin if private.has_catalog_access() then raise exception 'Expired access accepted'; end if; end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('studio.qa.admin'),true);
set local role authenticated;
do $$
declare draft_id uuid:=current_setting('studio.qa.draft')::uuid; edited public.stickers; stamp timestamptz;
begin
 if not private.is_catalog_admin() then raise exception 'Admin not recognized'; end if;
 select updated_at into stamp from public.stickers where id=draft_id;
 if not found or not exists(select id from public.catalog_admin_filenames() where id=draft_id and source_filename='qa-private.png') then
 raise exception 'Admin cannot review draft filename'; end if;
 select * into edited from public.update_catalog_draft(draft_id,'QA edited',array['qa'],array[current_setting('studio.qa.published_col')::uuid],stamp);
 if edited.title is distinct from 'QA edited' or edited.status is distinct from 'draft' then raise exception 'Admin edit failed'; end if;
 begin update public.stickers set status='published' where id=current_setting('studio.qa.draft')::uuid;
 raise exception 'Published without required asset metadata'; exception when check_violation then null; end;
end $$;
reset role;
do $$ begin
 if (select public from storage.buckets where id='sticker-originals') then raise exception 'Original bucket is public'; end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname in ('public','private') and c.relkind='r' and not c.relrowsecurity)
 then raise exception 'A catalogue table lacks RLS'; end if;
end $$;
rollback;
select 'passed' as catalog_security_qa,
 'anonymous API denied; role-specific rows and filenames; favorites isolated; draft edit; original access; RLS' as checks,
 'all test fixtures rolled back' as cleanup;

