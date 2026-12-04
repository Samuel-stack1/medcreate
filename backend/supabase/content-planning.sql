create function private.valid_story_scenes(value jsonb) returns boolean
language sql immutable set search_path=''
as $$
 select case when jsonb_typeof(value)='array' then
   jsonb_array_length(value) between 1 and 8 and not exists(
     select 1 from jsonb_array_elements(value) scene
     where jsonb_typeof(scene) is distinct from 'object'
       or jsonb_typeof(scene->'text') is distinct from 'string'
       or length(scene->>'text') not between 1 and 1800
       or jsonb_typeof(scene->'visual') is distinct from 'string'
       or length(scene->>'visual')>600
       or jsonb_typeof(scene->'sticker_id') is distinct from 'string'
       or ((scene->>'sticker_id')<>'' and (scene->>'sticker_id') !~ '^[0-9a-f-]{36}$')
   ) else false end
$$;
revoke all on function private.valid_story_scenes(jsonb) from public,anon;
grant execute on function private.valid_story_scenes(jsonb) to authenticated,service_role;

create table public.content_plans (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 140),
 objective text not null check(objective in ('engagement','education','curiosity','sales')),
 topic text not null check(length(btrim(topic)) between 1 and 160),
 specialty text not null default '' check(length(specialty)<=60),
 scenes jsonb not null check(private.valid_story_scenes(scenes)),
 scheduled_at timestamptz,
 time_zone text not null check(length(time_zone) between 1 and 100),
 reminder_lead smallint not null default 10 check(reminder_lead in (0,10,30,60)),
 reminder_at timestamptz generated always as (((scheduled_at at time zone 'UTC') - reminder_lead * interval '1 minute') at time zone 'UTC') stored,
 reminded_at timestamptz,
 status text not null default 'planned' check(status in ('planned','posted')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index content_plans_user_updated_idx on public.content_plans(user_id,updated_at desc,id);
create index content_plans_due_idx on public.content_plans(user_id,reminder_at) where status='planned' and reminded_at is null;
alter table public.content_plans enable row level security;
revoke all on public.content_plans from public,anon,authenticated;
grant select,insert,update,delete on public.content_plans to authenticated;
grant all on public.content_plans to service_role;
create policy content_plans_read on public.content_plans for select to authenticated using(user_id=(select auth.uid()));
create policy content_plans_insert on public.content_plans for insert to authenticated with check(user_id=(select auth.uid()));
create policy content_plans_update on public.content_plans for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy content_plans_delete on public.content_plans for delete to authenticated using(user_id=(select auth.uid()));
create trigger content_plans_touch before update on public.content_plans for each row execute function private.touch_updated_at();
