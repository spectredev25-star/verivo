-- BUILD 1.1: prevent public and customer access to private store columns.
-- Public storefront queries retain only the fields required to identify an
-- active store. Admin-only contact details are returned through a guarded RPC.

revoke select on table public.stores from public, anon, authenticated;
grant select (id, name, slug, description, logo_url, status)
on table public.stores to anon, authenticated;

-- Public Data API access is constrained at the database layer as well as
-- in the server catalogue queries. Active products with zero stock are not
-- publicly discoverable, and their image metadata is not publicly readable.
drop policy if exists "Public can view active products" on public.products;
create policy "Public can view eligible in-stock products"
on public.products
for select
to anon, authenticated
using (
  status = 'active'
  and stock_quantity > 0
  and exists (
    select 1
    from public.stores s
    where s.id = products.store_id
      and s.status = 'active'
  )
);

drop policy if exists "Public can view images of active products" on public.product_images;
create policy "Public can view images of eligible in-stock products"
on public.product_images
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = product_images.product_id
      and p.status = 'active'
      and p.stock_quantity > 0
      and s.status = 'active'
  )
);

-- Product image metadata is written only after the backend validates the
-- uploaded bytes and verifies ownership. Direct Data API inserts are denied.
revoke insert on table public.product_images from public, anon, authenticated;
revoke insert (product_id, image_url, alt_text, display_order)
on table public.product_images from public, anon, authenticated;

create or replace function public.get_admin_vendor_store_details(
  p_store_ids uuid[]
)
returns table (
  id uuid,
  name text,
  slug text,
  phone text,
  address text
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null or not exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'admin'::public.app_role
  ) then
    raise exception 'Not authorized to read vendor contact details';
  end if;

  return query
  select s.id, s.name, s.slug, s.phone, s.address
  from public.stores s
  where s.id = any(coalesce(p_store_ids, array[]::uuid[]));
end;
$function$;

revoke all on function public.get_admin_vendor_store_details(uuid[])
from public, anon, authenticated;
grant execute on function public.get_admin_vendor_store_details(uuid[])
to authenticated;


-- A small database-backed sliding-window limiter for product image uploads.
-- This is shared across serverless instances and does not rely on process memory.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.product_image_upload_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null,
  upload_count integer not null default 0 check (upload_count >= 0),
  updated_at timestamptz not null default now()
);

alter table private.product_image_upload_rate_limits enable row level security;
revoke all on table private.product_image_upload_rate_limits
from public, anon, authenticated;

create or replace function public.consume_product_image_upload_rate_limit()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_upload_count integer;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null or not exists (
    select 1
    from public.user_roles ur
    where ur.user_id = v_user_id
      and ur.role = 'vendor'::public.app_role
  ) then
    raise exception 'Vendor upload access required';
  end if;

  insert into private.product_image_upload_rate_limits as limits (
    user_id, window_started_at, upload_count, updated_at
  )
  values (v_user_id, now(), 1, now())
  on conflict (user_id) do update
  set
    window_started_at = case
      when limits.window_started_at <= now() - interval '10 minutes'
        then now()
      else limits.window_started_at
    end,
    upload_count = case
      when limits.window_started_at <= now() - interval '10 minutes'
        then 1
      else least(limits.upload_count + 1, 21)
    end,
    updated_at = now()
  returning upload_count into v_upload_count;

  return v_upload_count <= 20;
end;
$function$;

revoke all on function public.consume_product_image_upload_rate_limit()
from public, anon, authenticated;
grant execute on function public.consume_product_image_upload_rate_limit()
to authenticated;


-- Vendor/customer pages obtain their own store identity without filtering on
-- the private owner_id column through the public Data API.
create or replace function public.get_my_store_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_store jsonb;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null or not exists (
    select 1
    from public.user_roles ur
    where ur.user_id = v_user_id
      and ur.role = any(array[
        'customer'::public.app_role,
        'vendor'::public.app_role
      ])
  ) then
    raise exception 'Not authorized to read own store summary';
  end if;

  select jsonb_build_object(
    'id', s.id,
    'name', s.name,
    'slug', s.slug,
    'status', s.status
  )
  into v_store
  from public.stores s
  where s.owner_id = v_user_id;

  return v_store;
end;
$function$;

revoke all on function public.get_my_store_summary()
from public, anon, authenticated;
grant execute on function public.get_my_store_summary()
to authenticated;


-- RLS policies in other tables must not need direct SELECT access to the
-- private stores.owner_id column. This guarded helper answers only whether
-- the authenticated customer/vendor owns the supplied store ID.
create or replace function public.is_my_store(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    (select auth.uid()) is not null
    and exists (
      select 1
      from public.stores s
      join public.user_roles ur on ur.user_id = (select auth.uid())
      where s.id = p_store_id
        and s.owner_id = (select auth.uid())
        and ur.role = any(array[
          'customer'::public.app_role,
          'vendor'::public.app_role
        ])
    );
$function$;

revoke all on function public.is_my_store(uuid)
from public, anon, authenticated;
grant execute on function public.is_my_store(uuid)
to authenticated;

create or replace function public.has_app_role(p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null and exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = p_role
  );
$function$;

revoke all on function public.has_app_role(public.app_role)
from public, anon, authenticated;
grant execute on function public.has_app_role(public.app_role)
to authenticated;

create or replace function public.is_my_vendor_store(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null and exists (
    select 1 from public.stores s
    join public.user_roles ur on ur.user_id = (select auth.uid())
    where s.id = p_store_id
      and s.owner_id = (select auth.uid())
      and s.status = 'active'
      and ur.role = 'vendor'::public.app_role
  );
$function$;

create or replace function public.is_my_customer_store(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null and exists (
    select 1 from public.stores s
    join public.user_roles ur on ur.user_id = (select auth.uid())
    where s.id = p_store_id
      and s.owner_id = (select auth.uid())
      and s.status = 'pending'
      and ur.role = 'customer'::public.app_role
  );
$function$;

revoke all on function public.is_my_vendor_store(uuid)
from public, anon, authenticated;
grant execute on function public.is_my_vendor_store(uuid) to authenticated;

revoke all on function public.is_my_customer_store(uuid)
from public, anon, authenticated;
grant execute on function public.is_my_customer_store(uuid) to authenticated;

-- Replace cross-table owner_id policy lookups with the guarded helper.
drop policy if exists "Approved vendors can view their own products" on public.products;
create policy "Approved vendors can view their own products"
on public.products for select to authenticated
using (
  exists (
    select 1 from public.stores s
    where s.id = products.store_id
      and public.is_my_vendor_store(s.id)
      and s.status = 'active'
  )
);

drop policy if exists "Approved vendors can update their own products" on public.products;
create policy "Approved vendors can update their own products"
on public.products for update to authenticated
using (
  exists (
    select 1 from public.stores s
    where s.id = products.store_id
      and public.is_my_vendor_store(s.id)
      and s.status = 'active'
  )
)
with check (
  exists (
    select 1 from public.stores s
    where s.id = products.store_id
      and public.is_my_vendor_store(s.id)
      and s.status = 'active'
  )
);

drop policy if exists "Approved vendors can delete their own products" on public.products;
create policy "Approved vendors can delete their own products"
on public.products for delete to authenticated
using (
  exists (
    select 1 from public.stores s
    where s.id = products.store_id
      and public.is_my_vendor_store(s.id)
      and s.status = 'active'
  )
);

drop policy if exists "Vendors can create products for their own store" on public.products;
create policy "Vendors can create products for their own store"
on public.products for insert to authenticated
with check (
  status = any(array['draft'::text, 'active'::text])
  and exists (
    select 1 from public.stores s
    where s.id = products.store_id
      and public.is_my_vendor_store(s.id)
      and s.status = 'active'
  )
);

drop policy if exists "Approved vendors can view their product images" on public.product_images;
create policy "Approved vendors can view their product images"
on public.product_images for select to authenticated
using (
  exists (
    select 1 from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = product_images.product_id
      and public.is_my_vendor_store(s.id)
      and s.status = 'active'
  )
);

drop policy if exists "Approved vendors can add images to their products" on public.product_images;
create policy "Approved vendors can add images to their products"
on public.product_images for insert to authenticated
with check (
  exists (
    select 1 from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = product_images.product_id
      and public.is_my_vendor_store(s.id)
      and s.status = 'active'
  )
);

drop policy if exists "Approved vendors can remove their product images" on public.product_images;
create policy "Approved vendors can remove their product images"
on public.product_images for delete to authenticated
using (
  exists (
    select 1 from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = product_images.product_id
      and public.is_my_vendor_store(s.id)
      and s.status = 'active'
  )
);

drop policy if exists "Customers can submit their own vendor applications" on public.vendor_verifications;
create policy "Customers can submit their own vendor applications"
on public.vendor_verifications for insert to authenticated
with check (
  submitted_by = (select auth.uid())
  and status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and exists (
    select 1 from public.stores s
    where s.id = vendor_verifications.store_id
      and public.is_my_customer_store(s.id)
      and s.status = 'pending'
  )
);

-- Preserve verification-document access without granting SELECT on owner_id.
drop policy if exists "Applicants upload own pending store documents" on storage.objects;
create policy "Applicants upload own pending store documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'vendor-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.stores s
    where s.id::text = (storage.foldername(objects.name))[2]
      and public.is_my_customer_store(s.id)
      and s.status = 'pending'
  )
);

drop policy if exists "Approved vendors and admins view verification documents" on storage.objects;
create policy "Approved vendors and admins view verification documents"
on storage.objects for select to authenticated
using (
  bucket_id = 'vendor-documents'
  and (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = (select auth.uid())
        and ur.role = 'admin'::public.app_role
    )
    or (
      (storage.foldername(name))[1] = (select auth.uid())::text
      and exists (
        select 1 from public.stores s
            where s.id::text = (storage.foldername(objects.name))[2]
          and public.is_my_vendor_store(s.id)
          and s.status = 'active'
          
      )
    )
  )
);

-- Recreate the product-image owner read branch without selecting owner_id.
drop policy if exists "Users read eligible product images" on storage.objects;
create policy "Users read eligible product images"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'product-images'
  and (
    exists (
      select 1 from public.product_images pi
      join public.products p on p.id = pi.product_id
      join public.stores s on s.id = p.store_id
      where pi.image_url = objects.name
        and p.status = 'active'
        and p.stock_quantity > 0
        and s.status = 'active'
    )
    or (
      (storage.foldername(objects.name))[1] = (select auth.uid())::text
      and exists (
        select 1 from public.product_images pi
        join public.products p on p.id = pi.product_id
        join public.stores s on s.id = p.store_id
            where pi.image_url = objects.name
          and p.id::text = (storage.foldername(objects.name))[2]
          and public.is_my_vendor_store(s.id)
          and s.status = 'active'
          
      )
    )
  )
);


-- Admin and applicant/vendor RLS checks also use guarded role helpers so
-- API roles never need direct SELECT privileges on the internal user_roles table.
drop policy if exists "Admins can view all stores" on public.stores;
create policy "Admins can view all stores"
on public.stores for select to authenticated
using (public.has_app_role('admin'::public.app_role));

drop policy if exists "Applicants and vendors can update their own store details" on public.stores;
create policy "Applicants and vendors can update their own store details"
on public.stores for update to authenticated
using (
  owner_id = (select auth.uid())
  and (
    public.has_app_role('customer'::public.app_role)
    or public.has_app_role('vendor'::public.app_role)
  )
)
with check (
  owner_id = (select auth.uid())
  and (
    public.has_app_role('customer'::public.app_role)
    or public.has_app_role('vendor'::public.app_role)
  )
);

drop policy if exists "Customers can create their own pending store" on public.stores;
create policy "Customers can create their own pending store"
on public.stores for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and status = 'pending'
  and public.has_app_role('customer'::public.app_role)
);

drop policy if exists "Admins can view all applicant profiles" on public.profiles;
create policy "Admins can view all applicant profiles"
on public.profiles for select to authenticated
using (public.has_app_role('admin'::public.app_role));

drop policy if exists "Admins can view all vendor verifications" on public.vendor_verifications;
create policy "Admins can view all vendor verifications"
on public.vendor_verifications for select to authenticated
using (public.has_app_role('admin'::public.app_role));

drop policy if exists "Admins can view audit events" on public.audit_events;
create policy "Admins can view audit events"
on public.audit_events for select to authenticated
using (public.has_app_role('admin'::public.app_role));
