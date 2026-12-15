# Domain states

This document distinguishes application behavior from values verified in the
live Supabase database on 15 December 2026. The repository still has no
version-controlled migration baseline.

## User roles

The live database defines `public.app_role` with `customer`, `vendor`, and
`admin`. The authoritative role is stored in `user_roles.role`; the live
`profiles` table has no role column.

The live `handle_new_user()` trigger creates a profile and role row. It maps
registration intent `vendor` to `vendor` and defaults all other values to
`customer`; it does not assign `admin` from public registration metadata.

## Store status

The live `stores.status` column has a check constraint allowing:

- `pending`
- `active`
- `suspended`

Store creation inserts `pending`. The live
`review_vendor_verification` RPC changes the associated store to `active`
when a pending application is approved. Rejection updates the verification
record but does not change the store status in the inspected function body.

## Vendor verification status

The live `vendor_verifications.status` column has a check constraint allowing:

- `pending`
- `approved`
- `rejected`

New submissions insert `pending`. The review RPC accepts `approved` or
`rejected`, requires a pending application, records reviewer and review time,
and requires a non-empty reason for rejection. `not_submitted` remains a
local UI fallback and is not a database value.

## Product status

The live `products.status` column has a check constraint allowing:

- `draft`
- `active`
- `archived`

Product creation inserts `draft`. The application update endpoint accepts
all three values; it does not enforce a transition graph. Product deletion
removes the row rather than assigning a status.

## Category active flag

The live `categories.is_active` column is boolean and defaults to `true`.
The application selects active categories for product assignment.

## Migration note

These live values are evidence for the baseline migration only. Future
transitions or new states must be introduced through reviewed migrations and
corresponding application tests, not by editing this document alone.
