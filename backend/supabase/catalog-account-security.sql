-- The landing page uses published preview URLs directly, without database access.
revoke select on public.collections,public.stickers,public.collection_stickers from anon,authenticated;
grant select (id,slug,title,description,cover_path,status,sort_order) on public.collections to authenticated;
grant select (id,title,tags,original_path,preview_path,width_px,height_px,status,access_level,created_at,updated_at)
 on public.stickers to authenticated;
grant select (collection_id,sticker_id) on public.collection_stickers to authenticated;

alter policy collections_read on public.collections to authenticated
 using ((select private.is_catalog_admin()) or (status='published' and (select private.has_catalog_access())));
alter policy stickers_read on public.stickers to authenticated
 using ((select private.is_catalog_admin()) or (
   status='published' and (access_level='free' or (select private.has_catalog_access()))
 ));
alter policy collection_stickers_read on public.collection_stickers to authenticated
 using ((select private.is_catalog_admin()) or (
   (select private.has_catalog_access())
   and exists(select 1 from public.collections c where c.id=collection_id and c.status='published')
   and exists(select 1 from public.stickers s where s.id=sticker_id and s.status='published')
 ));

-- Only admins can retrieve import filenames. Other import columns stay server-only.
create function public.catalog_admin_filenames() returns table(id uuid,source_filename text)
language sql stable security definer set search_path = ''
as $$
 select s.id,s.source_filename from public.stickers s
 where (select private.is_catalog_admin())
 order by s.created_at desc,s.id
 limit 1000
$$;
revoke all on function public.catalog_admin_filenames() from public,anon;
grant execute on function public.catalog_admin_filenames() to authenticated;

-- Preserve the RPC signature while avoiding a full-row read of internal import fields.
create or replace function public.update_catalog_draft(p_id uuid,p_title text,p_tags text[],p_collection_ids uuid[],p_expected_updated_at timestamptz)
returns public.stickers language plpgsql security invoker set search_path = ''
as $$
declare result public.stickers; actual_updated_at timestamptz;
begin
 if not private.is_catalog_admin() then raise exception 'Admin access required' using errcode='42501'; end if;
 if length(btrim(p_title)) not between 1 and 140 or p_title is null
 or coalesce(cardinality(p_tags),0)>30 or coalesce(cardinality(p_collection_ids),0) not between 1 and 20
 or exists(select 1 from unnest(p_tags) t where t is null or length(t)>80)
 then raise exception 'Invalid draft metadata' using errcode='22023'; end if;
 if exists(select 1 from unnest(p_collection_ids) c where not exists(select 1 from public.collections pc where pc.id=c))
 then raise exception 'Unknown collection' using errcode='22023'; end if;
 select updated_at into actual_updated_at from public.stickers where id=p_id and status='draft' for update;
 if not found then raise exception 'Draft not found' using errcode='P0002'; end if;
 if p_expected_updated_at is distinct from actual_updated_at then raise exception 'Draft changed; reload before saving' using errcode='40001'; end if;
 update public.stickers set title=btrim(p_title),tags=coalesce(p_tags,'{}') where id=p_id returning id,title,tags,status,updated_at
 into result.id,result.title,result.tags,result.status,result.updated_at;
 delete from public.collection_stickers where sticker_id=p_id;
 insert into public.collection_stickers(collection_id,sticker_id) select distinct c,p_id from unnest(p_collection_ids) c;
 return result;
end $$;
