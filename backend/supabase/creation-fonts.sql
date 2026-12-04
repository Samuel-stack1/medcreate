-- Expand the font allowlist; ownership and all other validation stay unchanged.
begin;
alter table public.account_creations drop constraint account_creations_creation_check;
alter table public.account_creations add constraint account_creations_creation_check check (
   jsonb_typeof(creation)='object'
   and jsonb_typeof(creation->'text')='string' and length(creation->>'text')<=1000
   and creation->>'font' in ('serif','italic','sans','bold','dmserif','cormorant','bodoni','baskerville','lora','prata','cinzel','montserrat','raleway','josefin','quicksand','bebas','greatvibes','allura','sacramento','caveat')
   and creation->>'color' ~ '^#[0-9a-fA-F]{6}$'
   and (creation->>'size')::integer between 32 and 100
   and jsonb_typeof(creation->'outline')='boolean'
   and creation->>'image' ~ '^data:image/png;base64,[A-Za-z0-9+/]+={0,2}$'
   and length(creation->>'image')<=2097152
   and creation ?& array['text','font','color','size','outline','image']
 );
create or replace function private.valid_story_document(doc jsonb,owner_id uuid,project_id uuid) returns boolean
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
     or coalesce(l->>'font','') not in ('serif','italic','sans','bold','dmserif','cormorant','bodoni','baskerville','lora','prata','cinzel','montserrat','raleway','josefin','quicksand','bebas','greatvibes','allura','sacramento','caveat')
     or coalesce(l->>'color','') !~ '^#[a-fA-F0-9]{6}$' or coalesce(l->>'align','') not in ('left','center','right')
     or not private.story_number(l->'size',24,140) then return false;end if;
   elsif l->>'type'='sticker' then
    if coalesce(l->>'sticker_id','') !~ '^[a-f0-9-]{36}$' or (l->'color' is distinct from 'null'::jsonb and coalesce(l->>'color','') !~ '^#[a-fA-F0-9]{6}$') then return false;end if;
   else return false;end if;
  end loop;
 end loop;
 return true;
end $$;
commit;
