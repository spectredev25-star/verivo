-- BUILD 1.1: private product image storage with ownership-aware access.
-- Product images are delivered through short-lived signed URLs. Verification
-- documents remain in their existing private bucket and policies are untouched.

insert into storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
)
values (
  'product-images',
  'product-images',
  false,
  4194304,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update
set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Vendor uploads images for own products" on storage.objects;
-- No client INSERT policy is created. Only the authenticated backend route
-- writes validated image bytes using the server-only service-role client.

drop policy if exists "Users read eligible product images" on storage.objects;
create policy "Users read eligible product images"
on storage.objects
for select
to anon, authenticated
using (
  bucket_id = 'product-images'
  and (
    exists (
      select 1
      from public.product_images pi
      join public.products p on p.id = pi.product_id
      join public.stores s on s.id = p.store_id
      where pi.image_url = objects.name
        and p.status = 'active'
        and p.stock_quantity > 0
        and s.status = 'active'
    )
    or exists (
      select 1
      from public.product_images pi
      join public.products p on p.id = pi.product_id
      join public.stores s on s.id = p.store_id
      join public.user_roles ur on ur.user_id = s.owner_id
      where pi.image_url = objects.name
        and p.id::text = (storage.foldername(objects.name))[2]
        and (storage.foldername(objects.name))[1] = (select auth.uid())::text
        and s.owner_id = (select auth.uid())
        and s.status = 'active'
        and ur.role = 'vendor'::public.app_role
    )
  )
);
