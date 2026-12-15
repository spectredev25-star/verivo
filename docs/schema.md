# Database schema evidence

**Live project inspected:** Supabase project `Verivo` (`hsrsdxhimccgvuuelrgy`), 15 December 2026.  
**Repository ref:** `build-0.1/foundation-audit`.

This document now separates live database observations from application and PRD expectations. The live schema is not yet represented by version-controlled migration SQL.

## Live public tables

All eight observed public tables have RLS enabled.

| Table | Observed columns / purpose |
| --- | --- |
| `profiles` | `id`, `full_name`, `phone`, `avatar_url`, timestamps. PK `id`; FK to `auth.users(id)`. **No `role` or `status` column.** |
| `addresses` | `id`, `user_id`, `label`, `recipient_name`, `phone`, `address_line`, `city`, `state`, `country`, `latitude`, `longitude`, `is_default`, timestamps. FK to `profiles(id)`. |
| `user_roles` | `user_id`, `role` (`app_role`), `created_at`. PK `user_id`; FK to `auth.users(id)`. Enum values: `customer`, `vendor`, `admin`. |
| `stores` | `id`, `owner_id`, `name`, `slug`, `description`, `logo_url`, `phone`, `address`, `status`, timestamps. Owner and slug are unique. |
| `vendor_verifications` | `id`, `store_id`, `submitted_by`, `status`, `business_name`, `document_path`, `reviewed_by`, `reviewed_at`, `review_notes`, `created_at`. |
| `categories` | `id`, `name`, `slug`, `description`, `is_active`, `created_at`. Name and slug are unique. |
| `products` | `id`, `store_id`, `category_id`, `name`, `slug`, `description`, `price`, `currency`, `stock_quantity`, `status`, timestamps. Includes positive-price, nonnegative-stock, NGN-only and status/name/slug checks. |
| `product_images` | `id`, `product_id`, `image_url`, `alt_text`, `display_order`, `created_at`. |

Foreign keys, primary keys, unique constraints, check constraints and observed indexes were inspected in the live catalog. This summary is not a substitute for the generated baseline SQL.

## Live functions and trigger

| Object | Live observation |
| --- | --- |
| `public.handle_new_user()` | SECURITY DEFINER trigger function. Creates a profile and role row when an Auth user is created. It maps registration intent `vendor` to vendor and all other values to customer. |
| `public.review_vendor_verification(uuid,text,text)` | SECURITY DEFINER RPC. Checks `auth.uid()` against `user_roles.role = admin`, validates decision and pending state, updates verification, and activates the store on approval. |
| `public.prevent_role_change()` | SECURITY DEFINER trigger function. Its body reads `OLD.role` / `NEW.role`. |
| `prevent_profile_role_change` | BEFORE UPDATE trigger currently attached to `public.profiles`. The live `profiles` table has no `role` column. This is a confirmed schema/trigger mismatch and can cause profile updates to fail. |

## Live RLS and Storage observations

- RLS is enabled on all eight observed public tables.
- Policies exist for profile/role/address ownership, active public catalog reads, vendor-owned stores/products/images, vendor verification submission and admin verification reads.
- The `vendor-documents` Storage bucket exists and is private (`public = false`).
- Storage object policies allow authenticated vendors to upload under their own user-ID folder and allow that vendor or an admin to read.
- The bucket has no configured file-size limit or MIME allow-list in the live catalog.
- The admin review RPC is executable by authenticated users but contains an internal database-role check. This is intentional for the current authenticated RPC call path; retain the check and test it.
- Supabase security advisors report that the trigger-only SECURITY DEFINER functions `handle_new_user()` and `prevent_role_change()` are executable by anon/authenticated roles. Their direct EXECUTE grants should be removed; trigger invocation does not require those API grants.

## Migration tracking

- The Supabase migration-list tool returned no project migrations.
- The live database does not have `supabase_migrations.schema_migrations`.
- `storage.migrations` exists with eight rows, but it is Supabase Storage's internal migration table, not the project's CLI migration history.
- The repository has no `supabase/` directory or migration SQL.

## PRD alignment — do not silently reconcile

The Technical PRD describes a broader target model than the currently deployed foundation. Examples:

- PRD describes a role field on `profiles`; live implementation stores roles in `user_roles`.
- PRD describes `vendors`, `vendor_documents`, and vendor-oriented foreign keys; live foundation uses `stores`, `vendor_verifications`, and a Storage bucket.
- PRD describes address fields `address_line_1` / `address_line_2`; live table has `address_line`.
- PRD's cart, inventory, orders, payments, commissions, settlements, fulfillment, review, dispute, notification and audit entities are not in the current live public schema.

These are architecture/product decisions for later phases, not grounds to rename or create tables in a baseline migration. The baseline must faithfully represent the verified current database; future PRD-alignment changes need separate reviewed migrations.

## Next migration work

See [Database migration audit and recovery plan](database-migration-audit.md) and [Supabase migration runbook](../supabase/README.md).
