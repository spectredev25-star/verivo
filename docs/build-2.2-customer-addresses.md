# Build 2.2 — Customer Address Management

## Reconnaissance findings

- The connected live database already contained `public.addresses`; this build extends it rather than creating a second address table.
- Existing columns included `user_id`, `label`, `recipient_name`, `phone`, `address_line`, `city`, `state`, `country`, optional `latitude` / `longitude`, `is_default`, and timestamps.
- The existing table had RLS and owner-scoped SELECT/INSERT/DELETE policies, but authenticated UPDATE privilege and an UPDATE policy were missing.
- The live table was empty during reconnaissance. No address values were read.
- The current public catalogue queries select explicit public store/product columns and do not query `addresses`.
- No checkout route, orders table, or order-item table exists in the current repository/live schema.

## Data model

Build 2.2 adds nullable `address_line2` to the existing table. Coordinates remain optional; if either coordinate is supplied, both are required and database range constraints apply.

The migration adds database checks for recipient, phone, address, city, state, country and coordinate formats. A partial unique index enforces at most one default address per customer. An index supports customer-owned address retrieval.

## Authorization and integrity

- RLS remains enabled.
- SELECT, INSERT, UPDATE and DELETE policies require both `auth.uid() = user_id` and the authoritative `user_roles.role = customer`.
- UPDATE includes both `USING` and `WITH CHECK`, preventing ownership reassignment.
- Anonymous access is revoked. Authenticated users receive only the four row-level CRUD privileges; no TRUNCATE.
- API routes call `auth.getUser()`, independently verify the customer role, and add `user_id = auth.uid()` to every address mutation.
- Client-supplied `user_id` is ignored. UUIDs, field lengths, control characters, phone format, coordinate pairs and coordinate ranges are validated server-side and again by database constraints.
- Mutations require a same-origin request.
- `set_customer_default_address(uuid)` is SECURITY INVOKER, so normal grants and RLS remain in force. It serializes changes per customer and updates the previous/new default in one transaction.
- `updated_at` is maintained by a trigger.

## API and UI

- `GET /api/addresses`: retrieve only the signed-in customer's saved addresses.
- `POST /api/addresses`: create an address.
- `PATCH /api/addresses/:addressId`: edit an owned address.
- `DELETE /api/addresses/:addressId`: delete an owned address.
- `POST /api/addresses/:addressId/default`: atomically designate an owned address as default.
- `/addresses`: customer address management page.
- `components/addresses/address-selector.tsx`: reusable picker for a future checkout. It returns the selected address to its caller and does not persist a separate selection.

Public vendor/product responses must never include address rows or precise customer coordinates.

## Historical order snapshots and checkout boundary

The live schema has no orders or order-items table and the application has no checkout route. Therefore this build does not fabricate an order or payment workflow.

When checkout/order creation is implemented, it MUST copy the selected delivery details into immutable order snapshot columns (recipient name, phone, both address lines, city, state, country and, only if fulfilment requires them, coordinates). Order reads and fulfilment must use that snapshot, never join back to the mutable `addresses` row. Editing or deleting a saved address must not modify an existing order snapshot. The future order migration must add database-level tests proving this immutability.

The address selector is ready to be embedded in that checkout flow; actual checkout integration remains dependent on the future checkout route.

## Tests

- Unit validation: `pnpm test`.
- API ownership, origin and CRUD tests: `pnpm test`.
- Database authorization/integrity regression: `supabase test db`.
- The database regression file is transactional and rolls back its fixtures.
