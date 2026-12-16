# Build 0.1 — Foundation Readiness Report

**Repository:** `spectredev25-star/verivo`  
**Audited ref:** `main` at `d88e4393c05e9e83213b5611b00670d0c963c625`  
**Audit date:** 15 December 2026  
**Scope:** Repository audit plus read-only inspection of the live Supabase project. No production schema or data was changed.

## Executive assessment

The repository has a working Next.js App Router foundation with Supabase browser/server clients, role checks, vendor onboarding and verification, admin review, vendor product APIs, linting, unit tests and a successful GitHub Actions run on the audited main commit.

It is **not yet a verified production foundation**. The live schema and security objects have now been inspected, but the repository still lacks a CLI-generated migration baseline and the live project has no migration-history table. Application-level authorization must not be treated as proof of database authorization.

## 1. Repository and architecture

- Default branch: `main`.
- Audited commit: `d88e439` (merge of Phase 0 foundation).
- Repository is private.
- Application: Next.js App Router, React, TypeScript and Tailwind CSS 4.
- Backend services: Supabase Auth, PostgreSQL and Storage through `@supabase/ssr` and `@supabase/supabase-js`.
- UI uses existing local components and shadcn-related tooling.
- Tests use Vitest.
- Package manager is pinned to pnpm 10.33.2.

Main code areas:
- `app/(auth)`: login, registration, signup and password recovery.
- `app/(storefront)`: public storefront and product pages.
- `app/customer`, `app/vendor`, `app/admin`: role-specific areas.
- `app/api/vendor/products`: vendor product API handlers.
- `libs/supabase`: browser/server Supabase clients and role guards.
- `libs/*actions.ts`: vendor onboarding, verification and admin review operations.
- `components`: shared and role-specific UI.
- `tests`: current Vitest unit tests.

No root `middleware.ts` or `proxy.ts` was found. A helper exists at `libs/supabase/middleware.ts`, but it is not a root Next.js request entry point and does not call `auth.getUser()` itself. Session-refresh behaviour therefore remains unverified.

## 2. Environment variables and local setup

Application source references only:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Both are public client configuration values. No service-role key reference was found in the inspected source. This does not prove that deployment settings, repository secrets or external systems contain no other credentials.

The repository README documents:
1. Node.js 20.19 or newer.
2. pnpm 10; exact package manager pin is 10.33.2.
3. `pnpm install`.
4. A local `.env.local` containing the two Supabase public variables.
5. `pnpm dev` and local access at `http://localhost:3000`.

The `.gitignore` ignores `.env*`. No real environment values were copied into this report.

## 3. Toolchain and checks

- Next.js: 16.4.3.
- React / React DOM: 19.2.8.
- TypeScript: strict mode enabled.
- ESLint: 9.39.5 with Next.js Core Web Vitals and TypeScript configs.
- Vitest: 3.2.4.
- pnpm: 10.33.2; lockfile format 9.

Existing package scripts before this audit:
- `pnpm dev`
- `pnpm build`
- `pnpm start`
- `pnpm lint`
- `pnpm test`
- `pnpm test:watch`

A `typecheck` script was absent. Build 0.1 adds `pnpm typecheck` as `next typegen && tsc --noEmit` and includes it in CI. Generating route types first is required because the root layout uses Next.js's generated global `LayoutProps` helper. No dependency or lockfile change is required for this script.

## 4. Test and CI baseline

The active GitHub Actions workflow `.github/workflows/ci.yml` runs on push and pull request. It uses Node.js 22, pnpm 10.33.2 and frozen-lockfile installation.

On audited main commit `d88e4393c05e9e83213b5611b00670d0c963c625`, GitHub Actions run 49354903367 completed successfully. Its executed steps passed:
- `pnpm install --frozen-lockfile`
- `pnpm lint`
- `pnpm test`
- `pnpm build`

The PR run for the Phase 0 foundation also completed successfully.

The repository currently has two test files:
- `tests/product-validation.test.ts`
- `tests/vendor-verification-validation.test.ts`

They cover validation utilities, not database authorization or full application workflows. No local execution was performed as part of this remote repository inspection. The GitHub Actions results above are the recorded execution evidence.

CI did not previously run a dedicated TypeScript check. The first Build 0.1 attempt ran `tsc --noEmit` without generating Next.js route types and failed at `app/layout.tsx(22,50)` with `TS2304: Cannot find name 'LayoutProps'`. The existing root layout uses Next.js's generated global helper; the failure did not establish an application typing defect. The script was corrected to run `next typegen` before `tsc --noEmit`, following the Next.js 16 CLI guidance. The corrected branch CI result remains pending.

## 5. Authentication and authorization boundaries

Confirmed in application source:
- Browser and server Supabase clients use the publishable key and session cookies.
- `requireRole()` calls `auth.getUser()` and reads `user_roles.role` on the server.
- Admin, vendor and customer layouts invoke role checks.
- Vendor product APIs authenticate the user, read the database role, load a store by `owner_id`, require active store status, and scope product mutations by both product ID and store ID.
- Admin vendor review checks the authenticated user's database role before calling the review RPC.
- Admin document access checks the authenticated user's admin role before requesting a short-lived signed URL.

Important limitations:
- Public registration stores `registration_intent` in auth metadata; it does not create or grant an authoritative role.
- Role provisioning and admin assignment are not implemented in this repository.
- Application guards do not prove RLS is correct.
- The review RPC's internal authorization and transaction semantics are unknown.
- Actual Storage bucket privacy and object policies are unknown.
- Session refresh integration is not established by the current root file structure.

## 6. Database and Storage evidence

The connected Supabase project was identified as `Verivo` (`hsrsdxhimccgvuuelrgy`). Read-only inspection confirmed eight public tables: `profiles`, `addresses`, `user_roles`, `stores`, `vendor_verifications`, `categories`, `products`, and `product_images`. RLS is enabled on all eight.

The live database also contains:
- Enum `public.app_role` with `customer`, `vendor`, and `admin`.
- Functions `handle_new_user()`, `prevent_role_change()`, and `review_vendor_verification(...)`.
- A `prevent_profile_role_change` trigger on `profiles`.
- Private Storage bucket `vendor-documents` with authenticated object policies.
- Existing primary/foreign keys, check constraints, unique constraints and indexes.

The migration-list tool returned no migrations, and `supabase_migrations.schema_migrations` is absent. The eight rows in `storage.migrations` are Storage's internal migration records, not Verivo project migration history.

A confirmed trigger defect exists: `prevent_role_change()` reads `OLD.role` / `NEW.role`, but the trigger is attached to `profiles`, which has no `role` column. The role column is in `user_roles`. Profile UPDATE operations may therefore fail. The follow-up migration must move this trigger to `user_roles`.

Supabase security advisors also report that the trigger-only SECURITY DEFINER functions `handle_new_user()` and `prevent_role_change()` are executable by anon/authenticated roles. Their API EXECUTE grants should be revoked. The authenticated `review_vendor_verification` RPC remains part of the current application flow and contains its own database-admin authorization check; that check must be retained and tested.

The `vendor-documents` bucket is private, but no file-size limit or MIME allow-list is configured. Storage policy and advisor details are documented in `docs/database-migration-audit.md` and `docs/schema.md`.

The live schema differs from the Technical PRD target model (including `user_roles` vs role on `profiles`, `stores` vs `vendors`, address field names, and future cart/order/payment/inventory entities). Do not reconcile these differences inside a baseline migration without a separate approved design decision.

## 7. Domain state evidence

## 7. Domain state evidence

The existing `docs/domain-states.md` records application-observed values:
- Roles: `customer`, `vendor`, `admin`.
- Store: `pending`, `active`, `suspended`.
- Vendor verification: `pending`, `approved`, `rejected`; `not_submitted` is a local UI fallback.
- Product: `draft`, `active`, `archived`.
- Categories use an `is_active` boolean.

These are application-level observations, not verified database enum or constraint definitions. In particular, the RPC's effects on store state are not confirmed.

## 8. Security findings and risks

1. **RLS unverified — high priority:** no policy definitions or live database inspection are available. Never claim database isolation is secure until policies are inspected and tested.
2. **Role provisioning gap — high priority:** signup intent is not authorization; a controlled trusted provisioning process is needed before reliable role-based onboarding.
3. **Session refresh uncertain — medium priority:** no root middleware/proxy entry point was found; verify the supported Next.js 16 request lifecycle before relying on the helper.
4. **Storage privacy unknown — high priority:** verification documents must remain private; confirm bucket visibility, object policies and signed URL access against the actual project.
5. **RPC security unknown — high priority:** inspect function owner, grants, execution privileges, role checks and state changes before treating admin review as secure.
6. **Upload validation limitation — medium priority:** source validates MIME type and size but does not demonstrate file-signature/content inspection. Failed metadata insertion may leave an orphaned uploaded object.
7. **Branch enforcement uncertain:** branch metadata did not mark the listed branches as protected. The current integration could not read branch-protection settings, so required-check enforcement cannot be confirmed.

No evidence of a service-role key reference was found in application source search. This is a scoped source finding, not a deployment-secret audit.

## 9. Migration strategy — gated on schema verification

Do not create migrations yet.

Recommended safe sequence:
1. Obtain authorized read-only access to the actual Supabase project.
2. Export or inspect the live schema, extensions, tables, columns, constraints, indexes, triggers, functions, grants, RLS policies and Storage buckets/policies.
3. Compare live objects with the application queries and the inferred inventory in `docs/schema.md`.
4. Record discrepancies and confirm ownership/production environment before proposing any migration.
5. Establish a baseline migration that accurately represents the verified schema; do not blindly replay baseline DDL against an existing production database.
6. Test migrations against a disposable/staging Supabase project and verify RLS with separate customer, vendor and admin identities.
7. Commit versioned migrations and document rollback/recovery procedures.
8. Apply to production only through an explicitly approved deployment process with backup and recovery readiness.

No production database change was made.

## 10. Build 0.1 changes

- Added `typecheck: next typegen && tsc --noEmit` to package scripts.
- Added `pnpm typecheck` to the CI workflow.
- Updated README development checks and local setup notes.
- Added this foundation readiness report.
- No dependencies were added or upgraded.
- No application feature, database or production configuration was changed.

## 11. Outstanding blockers

- Live Supabase schema and RLS inspection.
- Verification of Storage bucket configuration and policies.
- Inspection of `review_vendor_verification` definition and privileges.
- Controlled role provisioning and admin assignment design.
- Confirmation of session refresh behaviour under the deployed Next.js version.
- Successful corrected TypeScript check result on the Build 0.1 branch.
- Database/RLS integration and end-to-end tests.
- Confirmation that branch protection and required CI checks are enforced.
- Review of external Vercel environment variables and deployment settings by an authorized operator.

## Readiness conclusion

**Repository foundation: established, with a missing TypeScript check addressed in this branch.**

**Database and production security readiness: not verified.**

Build 0.1 must not be interpreted as production security certification or database readiness. The next database-dependent phase should begin only after read-only schema and policy verification.


## Build 0.2 inspection correction — 16 December 2026

The earlier Build 0.1 report is a point-in-time record and contains findings that were superseded by subsequent live inspection. The following current facts take precedence:

- The live database contains **nine** public tables, including `audit_events`, not eight.
- The live migration list contains the three Build 0.1 migration versions, and the matching SQL files are present in `supabase/migrations/`.
- The original foundation schema still lacks a verified CLI-generated baseline; this remains an outstanding reproducibility gate.
- The live `handle_new_user()` function creates customer roles for public signups; it does not trust registration intent to grant vendor.
- The live role-change trigger is attached to `user_roles`, as recorded in the committed Build 0.1 migration, not the stale trigger location described in this earlier report.
- Live RLS policy inspection and reversible SQL tests confirmed customer-to-customer profile, address and verification-metadata isolation, and blocked customer self-promotion.
- The prior Storage read policy did allow an applicant to read their own uploaded verification object. Build 0.2 proposes to restrict document reads to approved vendor owners and admins.
- Broad application-facing table grants, including `TRUNCATE`, were found. Build 0.2 proposes least-privilege grants and default-privilege restrictions for objects created by the `postgres` migration owner.
- Build 0.2 also aligns the application onboarding flow with the database's customer-first vendor application lifecycle.

The Build 0.2 changes are on a feature branch only. They have not been applied to production. See `docs/database-migration-audit.md` for the current findings and deployment gates.
