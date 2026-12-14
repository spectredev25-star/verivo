# Domain states

This document records the values currently used by the application. No new
states are introduced here. State definitions below are inferred from app
queries and writes; this repository contains no Supabase migrations.

## User roles

The role guard defines `customer`, `vendor`, and `admin`. Authorization reads
the role from `user_roles.role`; signup metadata is not authoritative.

**Transitions performed by application code:** none found. Role row creation
and role assignment are outside this repository.

## Store status

| Value | Current evidence |
| --- | --- |
| `pending` | Set when a vendor creates a store. |
| `active` | Required for product management and storefront listings; treated as verified with an approved verification. |
| `suspended` | Prevents further vendor verification submissions; also displayed by vendor pages. |

The application does not define a store-status union or enum. Other database
values may exist and cannot be established here.

**Transitions performed by application code:**

- Store creation inserts `pending`.
- The admin review action invokes `review_vendor_verification` with
  `approved` or `rejected`. The application code does not show the RPC body or
  the resulting store-status changes. Approval is expected by app checks to
  coincide with a store becoming `active`, but that transition is **not
  confirmed** here.

## Vendor verification status

| Value | Current evidence |
| --- | --- |
| `pending` | Set when a vendor submits an application; blocks another submission. |
| `approved` | Used by app checks and shown after review. |
| `rejected` | Used by the vendor UI and admin review flow. |
| `not_submitted` | Local UI fallback when no application row exists; not written to the database. |

There is no application-side verification status type definition.

**Transitions performed by application code:**

- New submissions insert `pending`.
- Admin review calls `review_vendor_verification` with a decision of
  `approved` or `rejected`; application-side validation disallows other
  decisions. Its database transition behavior is not visible in this repo.

## Product status

`ProductStatus` is currently `draft | active | archived`.

**Transitions performed by application code:**

- Product creation inserts `draft`.
- Product update endpoints accept any of `draft`, `active`, and `archived`;
  there are no code-level transition restrictions.
- Product deletion removes the row rather than assigning a status.

## Category active flag

Categories are selected for product assignment only when `is_active = true`.
No category status enum or application-side category state transition was
found. Whether categories can be deactivated, and what other values are
possible, are unknown from this repository.
