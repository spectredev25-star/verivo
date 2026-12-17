# Build 1.1 — Database regression coverage

The expanded pgTAP suite now verifies:
- Customers and vendors can retrieve only their own safe store summary.
- Anonymous and authenticated roles cannot select store owner IDs or vendor contact columns.
- Public catalogue joins still work with only safe store column grants.
- Vendors retain access to their own product and product-image metadata through existing RLS policies.
- Admin contact details are available only through the admin-checked RPC.
- Direct client image-object uploads and product-image metadata inserts are denied.
- The server-side service role can write the validated image object and metadata.
- The vendor upload allowance accepts 20 attempts and rejects the 21st in the same ten-minute window.
- Public image reads require an active product in an active store, and the bucket remains private.

The suite contains 50 assertions, including explicit checks that out-of-stock products and their image metadata are hidden from anonymous visitors. It must be run with `supabase test db` against a disposable or approved development database after applying both Build 1.1 migrations. It is not executed by the repository's current GitHub Actions workflow.
