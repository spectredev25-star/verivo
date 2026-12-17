# Build 1.1 — Owner-scoped store access

The public `stores` table no longer grants SELECT on `owner_id`, `phone`, or `address` to `anon` or `authenticated`.

All vendor/customer application lookups that previously used `.eq("owner_id", user.id)` now call `public.get_my_store_summary()`. The function accepts no store ID from the caller; it resolves the row from `auth.uid()`, verifies the caller has the customer or vendor role, and returns only `id`, `name`, `slug`, and `status`.

The admin-only `get_admin_vendor_store_details(uuid[])` RPC is separate and checks for the admin role before returning private contact fields. This avoids restoring broad SELECT access simply to preserve admin functionality.
