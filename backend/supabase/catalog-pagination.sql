-- Preserve the existing admin-only check; the client pages the result.
create or replace function public.catalog_admin_filenames()
returns table(id uuid, source_filename text)
language sql stable security definer
set search_path = ''
as $function$
 select s.id,s.source_filename from public.stickers s
 where (select private.is_catalog_admin())
 order by s.created_at desc,s.id
$function$;
