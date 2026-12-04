-- Client-facing wrappers remain SECURITY INVOKER and use the existing RLS.
create function public.catalog_session() returns jsonb
language sql stable security invoker set search_path = ''
as $$ select jsonb_build_object('is_admin',private.is_catalog_admin(),'has_access',private.has_catalog_access()) $$;
revoke all on function public.catalog_session() from public,anon;
grant execute on function public.catalog_session() to authenticated;

-- Metadata and category membership change together. Publishing is a separate step.
create function public.update_catalog_draft(p_id uuid,p_title text,p_tags text[],p_collection_ids uuid[],p_expected_updated_at timestamptz)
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
 update public.stickers set title=btrim(p_title),tags=coalesce(p_tags,'{}') where id=p_id returning * into result;
 delete from public.collection_stickers where sticker_id=p_id;
 insert into public.collection_stickers(collection_id,sticker_id) select distinct c,p_id from unnest(p_collection_ids) c;
 return result;
end $$;
revoke all on function public.update_catalog_draft(uuid,text,text[],uuid[],timestamptz) from public,anon;
grant execute on function public.update_catalog_draft(uuid,text,text[],uuid[],timestamptz) to authenticated;
