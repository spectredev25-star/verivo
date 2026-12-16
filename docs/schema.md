# Verivo database schema evidence

**Live project:** Supabase `Verivo` (`hsrsdxhimccgvuuelrgy`)  
**Inspected:** 16 December 2026  
**Repository branch:** `build-0.2/database-access-control`

This document records the live database observed during Build 0.2. It does not claim that a complete, CLI-generated baseline has been recovered.

## Live public tables

RLS is enabled on all nine tables.

| Table | Observed purpose / important columns |
| --- | --- |
| `profiles` | User profile: `id`, `full_name`, `phone`, `avatar_url`, timestamps. No role column. |
| `addresses` | User-owned address records; FK to profile. |
| `user_roles` | Canonical authorization role: `customer`, `vendor`, `admin`. |
| `stores` | Store owned by a user; states include pending, active and suspended. |
| `vendor_verifications` | Application metadata and Storage object path; pending, approved and rejected states. |
| `categories` | Product categories with `is_active`. |
| `products` | Store-owned catalogue items, price, stock, category and status. |
| `product_images` | Images associated with products. |
| `audit_events` | Append-oriented audit history written by database trigger functions. |

The canonical role source is `public.user_roles.role`, not user-editable Auth metadata or a profile column.

## Migration history

The live Supabase migration list contains these three Build 0.1 entries, and the matching SQL files are present in Git:

- `20261215174603_prd_customer_first_vendor_approval`
- `20261215174651_vendor_role_and_store_audit_trail`
- `20261215181647_audit_vendor_verification_review`

The original foundation schema still has no recovered, version-controlled baseline migration. Do not replay a fabricated baseline against the live project. Build 0.2 adds a follow-up access-control migration; it does not rewrite the three existing records.

## Identity and vendor approval

- Public signup creates a `customer` role.
- Vendor application submission does not itself grant selling access.
- A customer may create their own pending store and submit a pending verification application.
- The authenticated review RPC checks the caller's database role and only permits an administrator to approve or reject.
- Approval promotes the applicant to `vendor` and activates the store in the same database transaction.
- Product mutations remain restricted to approved vendor owners with an active store.

## Storage: `vendor-documents`

The bucket is private. Its configured limit is 10 MiB, and accepted MIME types are PDF, JPEG and PNG.

The Build 0.2 migration changes object policies so:
- A customer applicant can upload only into their own pending store folder.
- A customer applicant cannot download verification documents.
- An approved vendor can read documents only for their own active store.
- An administrator can read verification documents for review.

Administrators also receive dedicated SELECT policies for applicant profiles and stores so the admin review screen can load the related records without exposing those records to ordinary customers.
- No public read policy is created.

Object names follow `<user-id>/<store-id>/<random-file-name>.<extension>`.

## Build 0.2 access-control changes

The follow-up migration:
- Revokes broad `PUBLIC`, `anon` and `authenticated` table privileges before re-granting only required operations.
- Removes `TRUNCATE`, `REFERENCES` and `TRIGGER` from application-facing roles.
- Restricts public reads to the active public catalogue.
- Keeps user-role and audit-event writes outside direct API access.
- Tightens Storage object read and upload policies.
- Revokes direct API execution of trigger-only functions.
- Retains authenticated execution of the review RPC because it performs an internal admin-role check.
- Changes default privileges for the `postgres` migration owner so future public tables/functions do not automatically receive broad API grants.

## Verification limits

The Build 0.2 migration and tests are committed on a feature branch only. They have not been applied to production. GitHub Actions must validate the application changes, and the SQL regression test must be run against a disposable/staging database before production deployment.

The initial schema baseline, full JWT-based customer/vendor/admin authorization tests, production deployment remain separate completion gates. The admin provisioning runbook is documented in `docs/admin-role-provisioning.md`.
