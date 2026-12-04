-- Run only inside a transaction, followed by ROLLBACK. No fixture persists.
select set_config('request.jwt.claims',json_build_object('sub',(select id from auth.users where email='studiomed1231@gmail.com'),'role','authenticated','is_anonymous',false)::text,true);
delete from private.catalog_access where user_id=auth.uid();
set local role authenticated;
do $$begin
 begin
 insert into public.account_profiles(user_id,name) values(auth.uid(),'security-qa') on conflict(user_id) do update set name=excluded.name;
 raise exception 'QA failed: inactive account could write';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
insert into private.catalog_access(user_id,expires_at) values(auth.uid(),now()+interval '1 hour');
delete from public.account_imports where user_id=auth.uid();
set local role authenticated;
do $$begin
 for i in 1..20 loop
 insert into public.account_imports(user_id,device_id) values(auth.uid(),gen_random_uuid());
 end loop;
 begin
 insert into public.account_imports(user_id,device_id) values(auth.uid(),gen_random_uuid());
 raise exception 'QA failed: quota did not reject';
 exception when raise_exception then
 if sqlerrm<>'account_quota_exceeded' then raise;end if;
 end;
 -- Updating an existing profile uses the same quota guard, but must remain allowed.
 insert into public.account_profiles(user_id,name) values(auth.uid(),'security-qa') on conflict(user_id) do update set name=excluded.name;
 insert into public.account_profiles(user_id,name) values(auth.uid(),'security-qa-2') on conflict(user_id) do update set name=excluded.name;
end $$;
reset role;
update private.account_write_windows set writes=120,started_at=clock_timestamp() where user_id=auth.uid();
set local role authenticated;
do $$begin
 begin
 update public.account_profiles set name='rate-limited' where user_id=auth.uid();
 raise exception 'QA failed: rate limit did not reject';
 exception when sqlstate 'PGRST' then null;end;
end $$;
reset role;
select 'inactive access denied, quota enforced, upsert preserved, rate limit enforced' as security_qa;
