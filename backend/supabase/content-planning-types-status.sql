-- Keep planned accepted for previously opened clients during rollout.
alter table public.content_plans drop constraint content_plans_status_check;
alter table public.content_plans add constraint content_plans_status_check
 check(status in ('planned','idea','production','ready','posted'));
alter table public.content_plans alter column status set default 'idea';
alter table public.content_plans add column content_type text not null default 'outro'
 check(content_type in ('bastidores','educativo','divulgacao','outro'));
update public.content_plans set status='idea' where status='planned';
drop index public.content_plans_due_idx;
create index content_plans_due_idx on public.content_plans(user_id,reminder_at)
 where status<>'posted' and reminded_at is null;
