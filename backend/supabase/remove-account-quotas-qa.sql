-- Run after the proposed function definitions, within BEGIN ... ROLLBACK only.
select set_config('request.jwt.claims',json_build_object('sub',(select user_id from public.account_imports group by user_id order by count(*) desc limit 1),'role','authenticated','is_anonymous',false)::text,true);
insert into private.catalog_access(user_id,expires_at) values(auth.uid(),now()+interval '1 hour')
on conflict(user_id) do update set expires_at=excluded.expires_at;
delete from public.account_imports where user_id=auth.uid();
insert into private.account_write_windows(user_id,writes) values(auth.uid(),0)
on conflict(user_id) do update set writes=0,started_at=clock_timestamp();
set local role authenticated;
do $$begin
 for i in 1..25 loop
  perform public.import_local_library(gen_random_uuid(),null,'[]'::jsonb,'[]'::jsonb);
 end loop;
 if (select count(*) from public.account_imports where user_id=auth.uid())<>25 then raise exception 'Import regression';end if;
end $$;
reset role;
insert into public.account_creations(user_id,id,creation)
select auth.uid(),'quota-qa-'||i,jsonb_build_object('text','QA','font','serif','color','#ffffff','size',48,'outline',false,'image','data:image/png;base64,AAAA')
from generate_series(1,201) i;
set local role authenticated;
insert into public.account_creations(user_id,id,creation)
values(auth.uid(),'quota-qa-202',jsonb_build_object('text','QA','font','serif','color','#ffffff','size',48,'outline',false,'image','data:image/png;base64,AAAA'));
do $$begin
 begin
  insert into public.account_profiles(user_id,name) values(gen_random_uuid(),'Not allowed');
  raise exception 'Ownership protection failed';
 exception when insufficient_privilege then null;end;
end $$;
reset role;
update private.account_write_windows set writes=120,started_at=clock_timestamp() where user_id=auth.uid();
set local role authenticated;
do $$begin
 begin
  insert into public.account_profiles(user_id,name) values(auth.uid(),'Rate QA') on conflict(user_id) do update set name=excluded.name;
  raise exception 'Rate protection failed';
 exception when sqlstate 'PGRST' then null;end;
end $$;
reset role;
select jsonb_build_object('device_imports',(select count(*) from public.account_imports where user_id=auth.uid()),'test_creations',(select count(*) from public.account_creations where user_id=auth.uid() and id like 'quota-qa-%'),'ownership_and_rate_checks','passed','storage_quota_removed',(select pg_get_functiondef('private.story_upload_allowed()'::regprocedure) not like '%account_quota_exceeded%')) as regression_qa;
