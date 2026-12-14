-- Remove cumulative account quotas. Keep ownership, subscription and write-rate checks.
-- The legacy function names remain so existing triggers/policies keep their grants.
create or replace function private.check_account_quota() returns trigger
language plpgsql volatile security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if current_setting('role',true) is distinct from 'authenticated' then return new; end if;
 if new.user_id is distinct from uid then
  raise exception using errcode='42501',message='owner_mismatch';
 end if;
 perform private.guard_account_write();
 return new;
end $$;

create or replace function private.story_upload_allowed() returns boolean
language plpgsql volatile security definer set search_path='' as $$
begin
 perform private.guard_account_write();
 return true;
end $$;
