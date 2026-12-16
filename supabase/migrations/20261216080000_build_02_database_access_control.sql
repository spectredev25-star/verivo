-- Build 0.2: tighten application-facing table grants and verification storage access.
-- This migration intentionally does not recreate the existing schema or rewrite
-- the three already-recorded Build 0.1 migrations.

begin;

-- RLS does not protect TRUNCATE. Remove broad table grants before granting
-- only the operations used by the current application and existing policies.
revoke all privileges on table
  public.profiles,
  public.addresses,
  public.user_roles,
  public.stores,
  public.vendor_verifications,
  public.categories,
  public.products,
  public.product_images,
  public.audit_events
from public, anon, authenticated;

-- Public catalog reads only. RLS continues to restrict rows to active records.
grant select on table
  public.stores,
  public.categories,
  public.products,
  public.product_images
to anon;

-- Authenticated users can read the rows allowed by the existing RLS policies.
grant select on table
  public.profiles,
  public.addresses,
  public.user_roles,
  public.stores,
  public.vendor_verifications,
  public.categories,
  public.products,
  public.product_images,
  public.audit_events
to authenticated;

-- Customer address operations. No UPDATE grant is issued because the live
-- schema currently has no address UPDATE policy.
grant insert, delete on table public.addresses to authenticated;

-- Customer-first vendor application lifecycle.
grant insert, update on table public.stores to authenticated;
grant insert on table public.vendor_verifications to authenticated;

-- Only approved vendors can mutate their own catalogue rows, as enforced by RLS.
grant insert, update, delete on table public.products to authenticated;
grant insert, delete on table public.product_images to authenticated;

-- No application-facing role receives TRUNCATE, REFERENCES or TRIGGER.
-- Audit rows are written by trusted trigger functions, not by API clients.

-- Prevent future objects created by the project owner roles from inheriting
-- broad API-role grants. New tables/functions must receive explicit grants.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
-- The admin review screen must be able to load the applicant and pending
-- store details associated with verification rows. These are admin-only reads.
drop policy if exists "Admins can view all applicant profiles" on public.profiles;
create policy "Admins can view all applicant profiles"
on public.profiles
for select
to authenticated
using (
  exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'admin'::public.app_role
  )
);

drop policy if exists "Admins can view all stores" on public.stores;
create policy "Admins can view all stores"
on public.stores
for select
to authenticated
using (
  exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'admin'::public.app_role
  )
);

-- Applicant uploads remain possible while their store is pending, but the
-- object path must identify that exact store: <user-id>/<store-id>/<file>.
drop policy if exists "Applicants upload own verification documents"
  on storage.objects;
create policy "Applicants upload own pending store documents"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'vendor-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.user_roles ur
    join public.stores s on s.owner_id = ur.user_id
    where ur.user_id = (select auth.uid())
      and ur.role = 'customer'::public.app_role
      and s.status = 'pending'
      and s.id::text = (storage.foldername(name))[2]
  )
);

-- Applicants are customers until approved. They must not be able to download
-- their submitted verification documents. Reads are limited to administrators
-- and approved vendor owners for the matching store folder.
drop policy if exists "Vendors and admins view verification documents"
  on storage.objects;
create policy "Approved vendors and admins view verification documents"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'vendor-documents'
  and (
    exists (
      select 1
      from public.user_roles ur
      where ur.user_id = (select auth.uid())
        and ur.role = 'admin'::public.app_role
    )
    or exists (
      select 1
      from public.user_roles ur
      join public.stores s on s.owner_id = ur.user_id
      where ur.user_id = (select auth.uid())
        and ur.role = 'vendor'::public.app_role
        and s.status = 'active'
        and s.id::text = (storage.foldername(name))[2]
    )
  )
);

-- Harden the verification audit trigger against search_path shadowing.
-- All application objects are schema-qualified; pg_catalog remains implicit.
create or replace function public.audit_vendor_verification_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.status is distinct from new.status then
    insert into public.audit_events (
      actor_user_id,
      action,
      target_type,
      target_id,
      previous_state,
      new_state,
      reason,
      metadata
    )
    values (
      coalesce(new.reviewed_by, auth.uid()),
      'vendor_verification.' || new.status,
      'vendor_verification',
      new.id,
      jsonb_build_object('status', old.status),
      jsonb_build_object('status', new.status, 'reviewed_at', new.reviewed_at),
      new.review_notes,
      jsonb_build_object(
        'store_id', new.store_id,
        'submitted_by', new.submitted_by
      )
    );
  end if;

  return new;
end;
$function$;

-- Trigger functions are not RPC endpoints. Their triggers can invoke them
-- without granting API clients direct EXECUTE privileges.
revoke execute on function public.handle_new_user()
  from public, anon, authenticated;
revoke execute on function public.prevent_role_change()
  from public, anon, authenticated;
revoke execute on function public.prevent_store_status_change()
  from public, anon, authenticated;
revoke execute on function public.audit_user_role_change()
  from public, anon, authenticated;
revoke execute on function public.audit_store_status_change()
  from public, anon, authenticated;
revoke execute on function public.audit_vendor_verification_review()
  from public, anon, authenticated;

-- The review RPC remains callable by authenticated sessions because its
-- function body performs an explicit auth.uid() + database-admin-role check.
revoke execute on function public.review_vendor_verification(uuid, text, text)
  from public, anon;
grant execute on function public.review_vendor_verification(uuid, text, text)
  to authenticated;

commit;
