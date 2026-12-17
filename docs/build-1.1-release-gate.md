# Build 1.1 — Release gate

Before merge/deployment:
1. Review both Build 1.1 migrations.
2. Ensure `SUPABASE_SERVICE_ROLE_KEY` exists only in Vercel server-side environment variables for Preview/Production as appropriate.
3. Run `supabase test db` against a disposable/development Supabase database after applying the migrations there.
4. Verify a vendor can upload a valid JPEG/PNG/WebP image through the UI.
5. Verify direct Storage uploads and direct `product_images` inserts from an authenticated vendor are denied.
6. Verify anonymous visitors can view images only for active listings in active stores.
7. Verify vendor/customer store lookups still work through `get_my_store_summary()` and admin contact lookup works only through the admin-checked RPC.
8. Confirm public catalogue, detail, product-image metadata, and Storage RLS all exclude out-of-stock products.
9. Apply migrations to production only after the PR is approved and merged.
