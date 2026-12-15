-- Enforce PRD v1.0 identity lifecycle: public signup -> customer;
-- only administrator approval grants vendor.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role)
  values (new.id, 'customer'::public.app_role)
  on conflict (user_id) do nothing;
  return new;
end;
$function$;

drop trigger if exists prevent_profile_role_change on public.profiles;
drop trigger if exists prevent_user_role_change on public.user_roles;

create or replace function public.prevent_role_change()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if old.role is distinct from new.role
     and (select auth.uid()) is not null
     and not exists (
       select 1 from public.user_roles actor_role
       where actor_role.user_id = (select auth.uid())
         and actor_role.role = 'admin'::public.app_role
     ) then
    raise exception 'Role cannot be changed by the user';
  end if;
  return new;
end;
$function$;

create trigger prevent_user_role_change
before update of role on public.user_roles
for each row execute function public.prevent_role_change();

create or replace function public.prevent_store_status_change()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if old.status is distinct from new.status
     and (select auth.uid()) is not null
     and not exists (
       select 1 from public.user_roles actor_role
       where actor_role.user_id = (select auth.uid())
         and actor_role.role = 'admin'::public.app_role
     ) then
    raise exception 'Store status can only be changed by an administrator';
  end if;
  return new;
end;
$function$;

drop trigger if exists prevent_store_status_change on public.stores;
create trigger prevent_store_status_change
before update of status on public.stores
for each row execute function public.prevent_store_status_change();

drop policy if exists "Vendors can create their own store" on public.stores;
create policy "Customers can create their own pending store"
on public.stores for insert to authenticated
with check (
  owner_id = (select auth.uid()) and status = 'pending'
  and exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'customer'::public.app_role
  )
);

drop policy if exists "Vendors can update their own store details" on public.stores;
create policy "Applicants and vendors can update their own store details"
on public.stores for update to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role in ('customer'::public.app_role, 'vendor'::public.app_role)
  )
)
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role in ('customer'::public.app_role, 'vendor'::public.app_role)
  )
);

drop policy if exists "Vendors can submit verification applications" on public.vendor_verifications;
create policy "Customers can submit their own vendor applications"
on public.vendor_verifications for insert to authenticated
with check (
  submitted_by = (select auth.uid())
  and status = 'pending' and reviewed_by is null and reviewed_at is null
  and exists (
    select 1 from public.stores s
    join public.user_roles ur on ur.user_id = s.owner_id
    where s.id = vendor_verifications.store_id
      and s.owner_id = (select auth.uid())
      and s.status = 'pending'
      and ur.role = 'customer'::public.app_role
  )
);

create or replace function public.review_vendor_verification(
  p_verification_id uuid, p_decision text, p_review_notes text default null
)
returns void language plpgsql security definer set search_path = ''
as $function$
declare
  v_application public.vendor_verifications%rowtype;
  v_store public.stores%rowtype;
  v_notes text;
  v_updated_roles integer;
begin
  if (select auth.uid()) is null or not exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'admin'::public.app_role
  ) then
    raise exception 'Not authorized to review vendor applications';
  end if;
  if p_decision is null or p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;
  v_notes := nullif(trim(p_review_notes), '');
  if p_decision = 'rejected' and v_notes is null then
    raise exception 'A reason is required when rejecting an application';
  end if;
  if length(v_notes) > 2000 then
    raise exception 'Review notes must be 2,000 characters or fewer';
  end if;
  select * into v_application
  from public.vendor_verifications where id = p_verification_id for update;
  if not found then raise exception 'Verification application not found'; end if;
  if v_application.status <> 'pending' then
    raise exception 'Only pending applications can be reviewed';
  end if;
  select * into v_store
  from public.stores where id = v_application.store_id for update;
  if not found or v_store.status <> 'pending' then
    raise exception 'Store is not awaiting verification';
  end if;
  if v_store.owner_id <> v_application.submitted_by then
    raise exception 'Application owner does not match store owner';
  end if;
  if p_decision = 'approved' then
    update public.user_roles set role = 'vendor'::public.app_role
    where user_id = v_store.owner_id and role = 'customer'::public.app_role;
    get diagnostics v_updated_roles = row_count;
    if v_updated_roles <> 1 then
      raise exception 'Applicant must have a customer role before approval';
    end if;
    update public.stores set status = 'active', updated_at = now()
    where id = v_store.id;
  end if;
  update public.vendor_verifications
  set status = p_decision, reviewed_by = (select auth.uid()),
      reviewed_at = now(), review_notes = v_notes
  where id = p_verification_id;
end;
$function$;

drop policy if exists "Vendors can view their own products" on public.products;
create policy "Approved vendors can view their own products"
on public.products for select to authenticated using (
  exists (
    select 1 from public.stores s
    join public.user_roles ur on ur.user_id = s.owner_id
    where s.id = products.store_id and s.owner_id = (select auth.uid())
      and s.status = 'active' and ur.role = 'vendor'::public.app_role
  )
);
drop policy if exists "Vendors can update their own products" on public.products;
create policy "Approved vendors can update their own products"
on public.products for update to authenticated
using (
  exists (
    select 1 from public.stores s
    join public.user_roles ur on ur.user_id = s.owner_id
    where s.id = products.store_id and s.owner_id = (select auth.uid())
      and s.status = 'active' and ur.role = 'vendor'::public.app_role
  )
)
with check (
  exists (
    select 1 from public.stores s
    join public.user_roles ur on ur.user_id = s.owner_id
    where s.id = products.store_id and s.owner_id = (select auth.uid())
      and s.status = 'active' and ur.role = 'vendor'::public.app_role
  )
);
drop policy if exists "Vendors can delete their own products" on public.products;
create policy "Approved vendors can delete their own products"
on public.products for delete to authenticated using (
  exists (
    select 1 from public.stores s
    join public.user_roles ur on ur.user_id = s.owner_id
    where s.id = products.store_id and s.owner_id = (select auth.uid())
      and s.status = 'active' and ur.role = 'vendor'::public.app_role
  )
);

drop policy if exists "Vendors can add images to their products" on public.product_images;
create policy "Approved vendors can add images to their products"
on public.product_images for insert to authenticated with check (
  exists (
    select 1 from public.products p
    join public.stores s on s.id = p.store_id
    join public.user_roles ur on ur.user_id = s.owner_id
    where p.id = product_images.product_id and s.owner_id = (select auth.uid())
      and s.status = 'active' and ur.role = 'vendor'::public.app_role
  )
);
drop policy if exists "Vendors can remove their product images" on public.product_images;
create policy "Approved vendors can remove their product images"
on public.product_images for delete to authenticated using (
  exists (
    select 1 from public.products p
    join public.stores s on s.id = p.store_id
    join public.user_roles ur on ur.user_id = s.owner_id
    where p.id = product_images.product_id and s.owner_id = (select auth.uid())
      and s.status = 'active' and ur.role = 'vendor'::public.app_role
  )
);
drop policy if exists "Vendors can view their product images" on public.product_images;
create policy "Approved vendors can view their product images"
on public.product_images for select to authenticated using (
  exists (
    select 1 from public.products p
    join public.stores s on s.id = p.store_id
    join public.user_roles ur on ur.user_id = s.owner_id
    where p.id = product_images.product_id and s.owner_id = (select auth.uid())
      and s.status = 'active' and ur.role = 'vendor'::public.app_role
  )
);

drop policy if exists "Vendors upload own verification documents" on storage.objects;
create policy "Applicants upload own verification documents"
on storage.objects for insert to authenticated with check (
  bucket_id = 'vendor-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.user_roles ur
    join public.stores s on s.owner_id = ur.user_id
    where ur.user_id = (select auth.uid())
      and ur.role = 'customer'::public.app_role and s.status = 'pending'
  )
);
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png']
where id = 'vendor-documents';

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.prevent_role_change() from public, anon, authenticated;
revoke execute on function public.prevent_store_status_change() from public, anon, authenticated;
revoke execute on function public.review_vendor_verification(uuid, text, text) from public, anon;
grant execute on function public.review_vendor_verification(uuid, text, text) to authenticated;
