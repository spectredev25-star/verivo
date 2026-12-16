# Verivo database migration and access-control audit

**Project:** Supabase `Verivo` (`hsrsdxhimccgvuuelrgy`)  
**Repository:** `spectredev25-star/verivo`  
**Latest inspection:** 16 December 2026  
**Feature branch:** `build-0.2/database-access-control`

## Verified migration state

The live Supabase migration list contains three entries, and the repository contains the matching SQL files:

1. `20261215174603_prd_customer_first_vendor_approval`
2. `20261215174651_vendor_role_and_store_audit_trail`
3. `20261215181647_audit_vendor_verification_review`

The previous Build 0.1 audit incorrectly reported an empty migration history and no SQL migration files. Those statements are superseded by this inspection.

The initial foundation schema is still not represented by a verified CLI-generated baseline. Do not invent one or replay a guessed baseline against production.

## Live database snapshot

Nine public tables were observed, all with RLS enabled:

`profiles`, `addresses`, `user_roles`, `stores`, `vendor_verifications`, `categories`, `products`, `product_images`, `audit_events`.

The canonical role is stored in `user_roles.role` with values `customer`, `vendor`, and `admin`. The project contains existing user, store, verification, audit and Storage records. Build 0.2 must preserve those records.

The `vendor-documents` bucket is private. Before Build 0.2, the read policy allowed a customer applicant to read objects in their own user-ID folder. The bucket configuration allowed PDF/JPEG/PNG up to 10 MiB.

## Confirmed security findings

### 1. Excessive table privileges

The live ACL/default-privilege catalog granted broad table privileges to `anon` and `authenticated`, including `TRUNCATE`. RLS does not provide row-level protection for `TRUNCATE`. A reversible transaction test confirmed that an authenticated SQL role could truncate `audit_events`; the transaction was rolled back and no records were lost.

### 2. Verification document read policy

The previous Storage read policy allowed an authenticated user to read any object whose first folder segment matched their own user ID. That included customer applicants, despite the policy name suggesting approved vendors and administrators only.

### 3. Customer-first onboarding mismatch

The live database supports customer-owned pending stores and customer verification submissions, but application server actions and the vendor layout required the `vendor` role. That blocked the intended onboarding lifecycle.

### 4. Upload validation mismatch

The application accepted PDF/JPEG/PNG/WebP up to 5 MiB, while the live Storage bucket allowed PDF/JPEG/PNG up to 10 MiB.

### 5. Verification scope

Read-only RLS checks confirmed that one customer could not read another user's profile, address or verification metadata, and a customer could not promote their own role to admin. These were simulated SQL-role checks, not a complete real-JWT integration suite.

## Build 0.2 feature-branch changes

The branch contains:

- A follow-up SQL migration that revokes broad table grants and grants only the operations required by the current application.
- Default-privilege changes for the `postgres` migration owner so newly created public tables/functions do not inherit broad API grants.
- Storage policy changes that keep applicant uploads limited to their own pending store and allow document reads only for approved store owners and administrators.
- Explicit function EXECUTE restrictions for trigger-only functions while retaining the admin-checked review RPC.
- Application changes allowing authenticated customers to create a pending store and submit verification before becoming vendors.
- Customer-applicant verification status access.
- Consistent 10 MiB PDF/JPEG/PNG upload validation in the server action and form UI.
- A SQL regression test for grants, catalog visibility, and the required Storage policies.
- A trusted-operator procedure for granting admin access in `docs/admin-role-provisioning.md`.

## Baseline and production gates

The feature branch does not fabricate the missing initial schema baseline. The baseline must be generated with the Supabase CLI from the live schema, reviewed, and recorded without replaying it against the existing production schema.

Before production deployment:

1. Run GitHub Actions and resolve every failing check.
2. Run the SQL regression test on a disposable/staging database after applying the branch migrations.
3. Test with separate real JWTs for customer A, customer B, applicant, approved vendor, and administrator.
4. Verify cross-vendor isolation, document access, self-approval denial, admin-only review, and customer self-promotion denial.
5. Review the migration diff and confirm no production records are modified or deleted.
6. Obtain explicit production deployment approval.

**Production Supabase has not been changed by Build 0.2.** The branch is a reviewable implementation, not a production deployment or security certification.
