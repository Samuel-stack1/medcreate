create function private.valid_creation_design(value jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
begin
 if jsonb_typeof(value) is distinct from 'object' then return false;end if;
 if not(value ?& array['layout','align','tracking','lineHeight','rotation','strokeWidth','strokeColor','shadow','uppercase'])
   or value-array['layout','align','tracking','lineHeight','rotation','strokeWidth','strokeColor','shadow','uppercase']<>'{}'::jsonb
   or jsonb_typeof(value->'tracking') is distinct from 'number'
   or jsonb_typeof(value->'lineHeight') is distinct from 'number'
   or jsonb_typeof(value->'rotation') is distinct from 'number'
   or jsonb_typeof(value->'strokeWidth') is distinct from 'number'
   or jsonb_typeof(value->'shadow') is distinct from 'boolean'
   or jsonb_typeof(value->'uppercase') is distinct from 'boolean' then return false;end if;
 return coalesce(value->>'layout' in ('plain','mixed','pill','underline')
   and value->>'align' in ('left','center','right')
   and (value->>'tracking')::numeric between -4 and 16
   and (value->>'lineHeight')::numeric between 0.9 and 1.8
   and (value->>'rotation')::numeric between -15 and 15
   and (value->>'strokeWidth')::numeric between 0 and 12
   and mod((value->>'strokeWidth')::numeric,1)=0
   and value->>'strokeColor' ~ '^#[A-Fa-f0-9]{6}$',false);
end $$;
revoke all on function private.valid_creation_design(jsonb) from public,anon;
grant execute on function private.valid_creation_design(jsonb) to authenticated,service_role;
alter table public.account_creations add constraint account_creations_design_check
 check(not(creation ? 'design') or private.valid_creation_design(creation->'design'));
