create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  previous_state jsonb,
  new_state jsonb,
  reason text,
  metadata jsonb,
  created_at timestamptz not null default now()
);
alter table public.audit_events enable row level security;
drop policy if exists "Admins can view audit events" on public.audit_events;
create policy "Admins can view audit events" on public.audit_events
for select to authenticated using (
  exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'admin'::public.app_role
  )
);
create index if not exists audit_events_actor_created_idx
  on public.audit_events (actor_user_id, created_at desc);
create index if not exists audit_events_target_idx
  on public.audit_events (target_type, target_id, created_at desc);

create or replace function public.audit_user_role_change()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if old.role is distinct from new.role then
    insert into public.audit_events (
      actor_user_id, action, target_type, target_id,
      previous_state, new_state, reason
    ) values (
      (select auth.uid()), 'user_role_changed', 'user_role', new.user_id,
      jsonb_build_object('role', old.role), jsonb_build_object('role', new.role),
      'Role changed through an authorized database operation'
    );
  end if;
  return new;
end;
$function$;
drop trigger if exists audit_user_role_change on public.user_roles;
create trigger audit_user_role_change after update of role on public.user_roles
for each row execute function public.audit_user_role_change();

create or replace function public.audit_store_status_change()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if old.status is distinct from new.status then
    insert into public.audit_events (
      actor_user_id, action, target_type, target_id,
      previous_state, new_state, reason
    ) values (
      (select auth.uid()), 'store_status_changed', 'store', new.id,
      jsonb_build_object('status', old.status), jsonb_build_object('status', new.status),
      'Store status changed through an authorized database operation'
    );
  end if;
  return new;
end;
$function$;
drop trigger if exists audit_store_status_change on public.stores;
create trigger audit_store_status_change after update of status on public.stores
for each row execute function public.audit_store_status_change();

revoke execute on function public.audit_user_role_change() from public, anon, authenticated;
revoke execute on function public.audit_store_status_change() from public, anon, authenticated;
