# Build 1.1 — Admin store details RPC

The admin vendor-review screen uses `public.get_admin_vendor_store_details(uuid[])` to retrieve private store contact fields after checking the caller's admin role in the application. The RPC independently repeats that authorization check in PostgreSQL before returning `phone` and `address`.

The client-side TypeScript contract is explicit: `id`, `name`, and `slug` are strings; `phone` and `address` are nullable strings. Public catalogue code continues to query only the safe store columns granted to API roles.
