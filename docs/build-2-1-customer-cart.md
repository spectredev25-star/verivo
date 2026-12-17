# Build 2.1 — Customer Cart

## Data model

- `customer_carts`: one row per Auth customer, keyed by `customer_id`.
- `customer_cart_items`: product reference and bounded quantity, unique per cart/product.
- Cart rows intentionally do not store price, currency, stock, or vendor IDs. Those values are resolved from the current catalogue.
- Product deletion cascades to its cart line; archived or suspended products remain visible as unavailable where catalogue RLS hides their details.

## Authorization and integrity

- Both tables have RLS enabled. Authenticated customers can select only their own cart and items.
- API roles have no direct cart-table write grants. Mutations use authenticated-only database functions.
- Each mutation checks `auth.uid()` and the authoritative `user_roles.role = 'customer'`.
- Add and quantity-update functions lock product/store rows, check active listing + active vendor store + vendor role, and enforce current stock before writing.
- Product/quantity uniqueness is enforced by a database constraint. Quantity is constrained to 1–1000.
- Mutation functions use a fixed empty search path, are SECURITY DEFINER only because they need controlled writes, and have EXECUTE revoked from PUBLIC/anon and granted only to authenticated. Each function checks the caller identity and role.
- API mutation routes require an exact same-origin Origin header. Client-supplied price, stock, currency, and vendor identifiers are ignored.

## API

- `GET /api/cart`: current customer's cart, current product prices, availability and vendor groups.
- `POST /api/cart`: add `{ productId, quantity? }`.
- `PATCH /api/cart/items/:itemId`: set `{ quantity }`.
- `DELETE /api/cart/items/:itemId`: remove an owned item.

Stock and price are read from the database, not accepted from request bodies. Unavailable or over-stock lines are excluded from the available subtotal and flagged in the cart UI.

## Vendor grouping and checkout boundary

The cart API groups eligible items by the current product store. Items with hidden/ineligible catalogue relationships are isolated as unavailable lines. The UI presents vendor groups and separate subtotals.

The current live schema has no orders, checkout, payment, or order-item tables. This build therefore does not create orders or claim to complete checkout. Each vendor group is the independent unit for the follow-on checkout/order implementation; a future checkout request must accept one vendor group only and revalidate all prices and stock in one database transaction.

## Tests

- Unit/API tests: `pnpm test`.
- Database authorization regression: `supabase test db` (includes `supabase/tests/database_customer_cart.test.sql`).
- The database regression script is transactional and rolls back its fixtures.
