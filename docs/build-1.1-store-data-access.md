# Build 1.1 — Store data access

The `stores` table contains both public identity fields and private vendor contact/ownership fields. A row-level policy alone is insufficient to hide selected columns when the role has table-wide SELECT.

Build 1.1 therefore:
- Revokes table-wide SELECT from `PUBLIC`, `anon`, and `authenticated`.
- Grants only `id`, `name`, `slug`, `description`, `logo_url`, and `status` to catalogue-facing API roles.
- Keeps existing RLS policies in place for row-level visibility and ownership.
- Moves admin-only `phone` and `address` retrieval to `get_admin_vendor_store_details(uuid[])`.
- Checks the caller's authoritative `user_roles.role = 'admin'` inside that SECURITY DEFINER function.
- Leaves the existing vendor approval RPC and vendor document access unchanged.

The database test suite checks that both anonymous and authenticated roles lack SELECT on `owner_id`, `phone`, and `address`, while public active-store and product-to-store catalogue joins continue to work. It also checks that a non-admin cannot call the contact-details RPC and an admin can.

Run the database regression suite after applying the migrations in a disposable Supabase database or approved development branch. Do not apply this migration directly to production before PR review and merge.


Vendor and customer pages that previously filtered the `stores` table by the private `owner_id` column now use `get_my_store_summary()`. This owner-scoped RPC checks the caller's customer/vendor role and returns only the caller's own store ID, name, slug, and status. It returns no owner ID, phone number, or address. This preserves existing onboarding and vendor dashboard lookups without restoring public SELECT access to `owner_id`.
