-- A confirmed account's administrative invite cannot be reused after deletion.
create function private.remove_deleted_admin_email() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.email_confirmed_at is not null then
    delete from private.catalog_admin_emails where email=lower(old.email);
  end if;
  return old;
end;
$$;
revoke all on function private.remove_deleted_admin_email() from public,anon,authenticated;

create trigger studio_remove_deleted_admin_email
after delete on auth.users
for each row execute function private.remove_deleted_admin_email();
