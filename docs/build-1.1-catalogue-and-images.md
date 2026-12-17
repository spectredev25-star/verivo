# Build 1.1 — Catalogue and Product Images

## Public catalogue rules

The homepage, product listing, product detail page, and `GET /api/products` use the authoritative `products`, `stores`, `product_images`, and `categories` records. Public discovery requires both `products.status = 'active'` and `stores.status = 'active'`; PostgreSQL RLS independently enforces the same eligibility boundary.

Out-of-stock active listings remain discoverable and are labelled unavailable. The homepage displays the newest eligible listings. Fabricated marketplace metrics have been removed. When no eligible products exist, the storefront displays an empty state rather than sample content.

Public API responses expose only product fields, public store ID/name, public category data, and a resolved product image URL. They do not return vendor owner IDs, contact details, addresses, verification documents, or internal database errors.

## Product image uploads

Vendors can select images during product creation or from the product edit screen. The upload route verifies the authenticated Supabase user, the authoritative `user_roles` record, active store ownership, and ownership of the target product. It does not trust client-supplied vendor IDs, paths, or filenames.

The server accepts JPEG, PNG, and WebP only, verifies the file signature against the declared MIME type, and enforces a 4 MiB maximum. The 4 MiB cap leaves room for multipart overhead under Vercel Functions' documented 4.5 MB request-body limit. After authentication, role, store, product ownership, file-size, and signature checks, the route writes the object and image metadata using a server-only Supabase service-role client. The key is never imported into client components or returned to the browser. The deployment must provide `SUPABASE_SERVICE_ROLE_KEY` as a server-side environment secret.

Files are stored under a server-generated path in the private `product-images` bucket. The database stores the object path in the existing `product_images.image_url` field. Public storefront pages request short-lived signed URLs; Storage RLS allows reads only for images attached to active products in active stores. An active vendor can also read images attached to their own store's products. Direct client INSERT access to `storage.objects` and `product_images` is revoked, so clients cannot bypass backend file validation.

The existing `vendor-documents` bucket remains private and its policies are not modified. Existing absolute HTTP(S) image URLs continue to render during the transition; new uploads use private object paths and signed URLs.

## Verification

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- `supabase test db` — includes regression assertions for direct client upload denial, direct metadata insert denial, server-side service-role writes, public access to eligible listing images, upload throttling, and private bucket configuration.

The Storage migration is version-controlled in `supabase/migrations`. Apply it to the live Supabase project only after this pull request is reviewed and merged.


## Vendor contact data boundary

The live `stores` table previously granted `anon` and `authenticated` broad SELECT privileges, including `owner_id`, `phone`, and `address`. Build 1.1 removes broad SELECT grants and grants only the store fields needed for catalogue discovery. The admin vendor-review page retrieves private store contact details through `get_admin_vendor_store_details(uuid[])`, a SECURITY DEFINER RPC that independently verifies the caller's admin role. Non-admin callers are rejected. The RPC does not grant access to the underlying private columns.


## Upload throttling

Uploads are limited to 20 attempts per authenticated vendor in a rolling ten-minute window. The counter is stored in a private PostgreSQL schema and updated atomically by a SECURITY DEFINER function, so limits are shared across serverless instances rather than held in process memory. The function independently checks the authoritative vendor role. The API returns HTTP 429 when the limit is reached.


The owner-scoped `get_my_store_summary()` RPC keeps vendor/customer pages working after the private `stores.owner_id` column is removed from public SELECT privileges. It returns only the caller's own store ID, name, slug, and status.
