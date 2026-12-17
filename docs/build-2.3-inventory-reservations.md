# Build 2.3 — Inventory Reservation Engine

## Reconnaissance

- The live database initially had `products.stock_quantity`, but no `inventory`, `inventory_reservations`, `orders`, or `order_items` tables.
- Existing customer cart RPCs lock product/store rows and validate `products.stock_quantity`; the public catalogue and cart UI also read this field.
- Vendor product create/edit APIs write `products.stock_quantity` directly.
- Existing product constraints reject negative stock. There was no reservation RPC, expiry worker, or order/payment lifecycle.
- The Technical PRD defines an inventory counter table, order-linked reservations, a 15-minute expiry and payment-verified conversion. The missing order tables had to be added from the PRD so a reservation can have a real foreign-key association with an order.

## Data model

- `orders` and `order_items` implement the relevant PRD fields and snapshot boundaries needed by this engine. They are not a checkout implementation.
- `inventory` is authoritative and unique per product:
  - `available_quantity`
  - `reserved_quantity`
  - `sold_quantity`
- Existing product rows are backfilled from `products.stock_quantity`.
- `products.stock_quantity` remains a compatibility mirror of `inventory.available_quantity`. A database trigger keeps existing catalogue/cart reads and vendor stock edits synchronized.
- `inventory_reservations` records one row per order/product, quantity, exact `expires_at`, status and terminal timestamps/reason.
- `inventory_reservation_events` records RESERVED, CONVERTED, RELEASED and EXPIRED events for reconciliation.

## Reservation transaction

`POST /api/orders/:orderId/reserve` calls the authenticated customer RPC.

The database function:
1. Verifies the authenticated customer owns the order and it is awaiting payment.
2. Locks the order.
3. Processes order lines in deterministic product-ID order.
4. Locks each product/store row, then its inventory row.
5. Uses a conditional database update requiring `available_quantity >= requested quantity`.
6. Moves quantity from available to reserved and writes the reservation/event rows.
7. Sets one shared expiry timestamp 15 minutes from reservation creation.

The whole RPC runs in one PostgreSQL transaction. Any unavailable product or insufficient quantity aborts every line; no partial reservation survives. Repeated requests reuse an identical active reservation set and do not double-reserve.

The lock order is product/store → inventory for reservation, conversion, release and vendor stock edits. The conditional update and row lock prevent two orders from consuming the same final unit. No client-side read/calculate/write stock operation is used.

## Lifecycle

- **Reserve:** AVAILABLE → RESERVED, with a 15-minute expiry.
- **Verified payment:** trusted backend marks the order PAID/SUCCESS, then calls `convert_order_inventory_reservations(order_id)`. This moves reserved quantity to sold and is idempotent.
- **Verified payment failure/cancellation:** trusted backend calls `release_order_inventory_reservations(order_id, reason)`. This restores available stock and records RELEASED.
- **Expiry:** `expire_inventory_reservations(batch_size)` releases expired pending-payment reservations and records EXPIRED. A Supabase Cron job invokes it every minute; `expires_at` remains the authoritative 15-minute deadline.

Conversion, release and expiry functions are not executable by anon/authenticated users. They are granted to `service_role`; the database cron worker runs as the trusted migration owner. Reservation creation is customer-authenticated and order-owner scoped.

## Security and reconciliation

- RLS is enabled on orders, order items, inventory, reservations and reservation events.
- Customers can read only their own order/reservation data; vendors can read orders/reservations for their own store; admins can read orders.
- API users cannot directly write orders, order items, inventory, reservations or event records.
- Customer reservation RPC checks `auth.uid()`, the authoritative customer role and order ownership.
- Payment conversion/release is restricted to trusted server/database workers; a browser return must never invoke it.
- Inventory and reservation functions use fixed object references and an empty search path. No dynamic SQL or client-supplied SQL fragments are used.
- The event ledger and reservation timestamps/status/reason support reconciliation of every stock transition.

## Scope boundary

This build does **not** implement checkout, order creation APIs, Paystack, payment records or webhooks. No customer can create an order through this build alone. The order and order-item tables are present as the PRD-defined foundation; the future checkout transaction must create the order and immutable item/address/vendor snapshots, then invoke the reservation endpoint. The future verified Paystack webhook must update payment/order state and call conversion or release within its trusted server workflow.

A late successful payment after reservation expiry must not convert expired stock. The payment integration must reconcile that provider result (normally refund/exception handling) rather than silently oversell.

## Tests

- Unit tests cover order UUID validation and safe HTTP error mapping.
- Database pgTAP regression covers initial stock backfill, counter mirroring, multi-product reservation, 15-minute expiry metadata, idempotency, insufficient stock, cross-customer denial, all-or-nothing rollback, payment conversion, duplicate conversion, payment-failure release, expiry release and event reconciliation.
- The migration was first tested inside a transaction and rolled back; after PR merge it was applied to the connected Supabase project and recorded in migration history.
- 44/44 pgTAP assertions passed.
- A live two-session race test used two authenticated customers, two different pending orders and one available product unit. Both reservation requests were submitted concurrently: exactly one succeeded, the other received `Insufficient available inventory`. Final counters were available=0, reserved=1, sold=0, with exactly one active reservation.
- The concurrency fixture users, store, product, orders, reservation and event rows were released and cleaned up after verification.
- Supabase Cron job `verivo-expire-inventory-reservations` is active on a one-minute schedule; its first recorded execution succeeded.
- Supabase Security Advisor reports the expected no-policy RLS informational findings for `inventory` and `inventory_reservation_events`: authenticated/anon roles have no table privileges, while trusted service operations bypass RLS. The authenticated SECURITY DEFINER reservation RPC is intentional and explicitly checks customer role and order ownership.
