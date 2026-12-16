-- BUILD 0.2: database privileges and private verification-document access.
-- This migration is additive/corrective: it preserves existing tables, rows,
-- role relationships, policies, triggers, and application data.

-- RLS is not a substitute for SQL privileges. In particular, TRUNCATE bypasses
-- row-level policies. Replace the current broad table grants with the minimum
-- operations supported by the verified Verivo workflows.
revoke all privileges on all tables in schema public from anon, authenticated;

-- Anonymous users can only read the public catalogue.
grant select on table
  public.categories,
  public.products,
  public.product_images,
  public.stores
to anon;

-- Authenticated users can read rows permitted by the existing table policies.
grant select on table
  public.addresses,
  public.audit_events,
  public.categories,
  public.product_images,
  public.products,
  public.profiles,
  public.stores,
  public.user_roles,
  public.vendor_verifications
to authenticated;

-- Customer-owned address operations.
grant insert, delete on table public.addresses to authenticated;

-- Customer vendor application / store onboarding and vendor store maintenance.
grant insert, update on table public.stores to authenticated;
grant insert on table public.vendor_verifications to authenticated;

-- Approved vendor catalogue operations.
grant insert, update, delete on table public.products to authenticated;
grant insert, delete on table public.product_images to authenticated;

-- Do not expose direct role or audit-event mutation to client sessions.
-- Vendor verification decisions are made only through the guarded RPC.
-- Profiles and categories remain read-only to client roles in this build.

-- Keep trigger-only SECURITY DEFINER functions unavailable as Data API RPCs.
revoke all on function public.handle_new_user()
  from public, anon, authenticated;
revoke all on function public.prevent_role_change()
  from public, anon, authenticated;
revoke all on function public.prevent_store_status_change()
  from public, anon, authenticated;
revoke all on function public.audit_user_role_change()
  from public, anon, authenticated;
revoke all on function public.audit_store_status_change()
  from public, anon, authenticated;
revoke all on function public.audit_vendor_verification_review()
  from public, anon, authenticated;

-- The review RPC is intentionally callable by authenticated sessions because
-- the admin UI uses it. Its SECURITY DEFINER body MUST retain its auth.uid()
-- + user_roles='admin' check; direct table writes remain unavailable.
revoke all on function public.review_vendor_verification(uuid, text, text)
  from public, anon;
grant execute on function public.review_vendor_verification(uuid, text, text)
  to authenticated;

-- SECURITY DEFINER review-audit trigger uses a fixed empty search_path and
-- schema-qualified object references.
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
      coalesce(new.reviewed_by, (select auth.uid())),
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

revoke all on function public.audit_vendor_verification_review()
  from public, anon, authenticated;

-- Applicants may upload to their own folder but must not read documents while
-- their account is still a customer. Admins can review all documents; vendors
-- can read only their own folder after their store and role are approved.
drop policy if exists "Vendors and admins view verification documents"
  on storage.objects;

drop policy if exists "Approved vendors and admins view verification documents"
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
    or (
      (storage.foldername(name))[1] = (select auth.uid())::text
      and exists (
        select 1
        from public.user_roles ur
        join public.stores s on s.owner_id = ur.user_id
        where ur.user_id = (select auth.uid())
          and ur.role = 'vendor'::public.app_role
          and s.status = 'active'
      )
    )
  )
);

-- Fail closed if any application table unexpectedly lacks RLS.
do $function$
begin
  if exists (
    select 1
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and not c.relrowsecurity
  ) then
    raise exception 'BUILD 0.2 requires RLS on every public table';
  end if;
end;
$function$;
