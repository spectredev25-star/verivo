# Verivo database migration audit and recovery plan

**Project:** Supabase `Verivo` (`hsrsdxhimccgvuuelrgy`)  
**Repository:** `spectredev25-star/verivo`  
**Inspected:** 15 December 2026  
**Repository branch:** `build-0.1/foundation-audit`

## Executive result

The earlier database-access blocker is resolved: the connected Supabase project was found and its live catalog was inspected read-only.

The migration problem is confirmed:

1. The repository contains no `supabase/` directory or SQL migrations.
2. Supabase's migration-list tool returns an empty history.
3. The database has no `supabase_migrations.schema_migrations` table.
4. The eight rows in `storage.migrations` belong to Supabase Storage internals and must not be mistaken for Verivo migration history.
5. The current live database is not empty. It has eight public tables, an enum, functions, RLS policies, a trigger and a private Storage bucket.

**No production schema or data was changed during this audit.**

## Verified live state

- Public tables: `profiles`, `addresses`, `user_roles`, `stores`, `categories`, `products`, `product_images`, `vendor_verifications`.
- RLS: enabled on all eight.
- Enum: `public.app_role` = `customer`, `vendor`, `admin`.
- Functions: `handle_new_user()`, `prevent_role_change()`, `review_vendor_verification(uuid,text,text)`.
- Storage bucket: `vendor-documents`, private.
- Storage object policies: vendor own-folder upload; vendor/admin read.
- Project migration history: empty / tracking table absent.

See `docs/schema.md` for the observed table, policy and object summary.

## Confirmed migration-related defects

### 1. No version-controlled schema baseline

The live schema has been maintained outside repository migrations. A new developer or environment cannot recreate the current database from Git. This also makes future drift detection and safe deployments unreliable.

**Fix:** generate the initial baseline from the live database using the Supabase CLI's supported `supabase db pull --remote` workflow. Do not hand-write a guessed baseline from application queries.

### 2. Role-protection trigger is attached to the wrong table

The live trigger `prevent_profile_role_change` is attached to `public.profiles`, but its trigger function reads `OLD.role` and `NEW.role`. The live `profiles` table has no `role` column; the role is stored in `public.user_roles`.

This is a real mismatch and may cause profile UPDATE statements to fail with a missing record field.

**Fix:** in a follow-up migration, remove the trigger from `profiles`, attach it to `user_roles` for role updates, and harden the function with an empty search path and qualified references. Test profile updates and attempts to self-change roles after applying to a disposable/staging database.

### 3. Trigger-only SECURITY DEFINER functions are exposed through the Data API

Supabase security advisors report anon/authenticated EXECUTE access to `public.handle_new_user()` and `public.prevent_role_change()`. They are trigger functions, not intended public RPC endpoints.

**Fix:** revoke EXECUTE from `PUBLIC`, `anon`, and `authenticated` for these two functions. The triggers can continue to invoke them. Keep the review RPC available to authenticated callers for the current app flow, but retain its internal `auth.uid()` + database-admin-role authorization check.

### 4. RLS policy performance warnings

The advisor reports row-by-row auth function evaluation in three address policies, the profile policy and the user-role policy. It also reports multiple permissive SELECT policies on products, product images, stores and vendor verifications.

These are performance findings, not proof of an authorization bypass. They should be optimized in a separate, behavior-preserving migration after policy tests exist; do not bundle broad policy rewrites into the baseline.

### 5. Storage bucket configuration is incomplete

The private `vendor-documents` bucket currently has no file-size limit or MIME allow-list. Decide allowed document types and limits from the product requirements before adding restrictions. Existing application-side checks are not a substitute for bucket-level limits.

## PRD alignment decisions required later

The live schema differs from the Technical PRD target model (for example, `user_roles` versus a role field on `profiles`; `stores` versus `vendors`; current address fields; and missing cart/order/payment/inventory/settlement/audit entities).

Do not rename, drop or create these objects merely to make the baseline look like the PRD. The initial migration records what exists today. Each target-model change must be a separate scope-approved migration with application compatibility and data migration planning.

## Safe baseline procedure

The Supabase CLI is not installed in the remote editing environment used for this repository work, so a CLI-generated baseline could not be produced or validated here. The repository must not contain a fabricated migration pretending to be a database dump.

On a trusted development machine with the Supabase CLI and Docker installed:

1. Check the CLI version and command flags with `supabase --version` and `supabase db pull --help`.
2. Initialize/link the repository to project ref `hsrsdxhimccgvuuelrgy` using the approved project credentials. Do not commit a database password or access token.
3. Run `supabase migration list --remote` to confirm the empty project migration history.
4. Run `supabase db pull --remote` and inspect the generated SQL. The first pull should create a baseline migration from the current remote schema. Review that it captures the custom public objects, Auth trigger, and Storage object policies.
5. The CLI may ask to record the baseline as applied in the remote migration history. This changes migration metadata on the live project, not application tables or data. Only confirm after the generated baseline has been reviewed and matches the live schema.
6. Commit the baseline to a feature branch. Do not use `db push` to replay it against the existing live database.
7. Create a second migration with `supabase migration new fix_role_guard_trigger_and_function_grants`. Add the targeted fix described below.
8. Test both migrations on a disposable/staging database with `supabase db reset`, then compare schema and test RLS with separate customer, vendor and admin identities.
9. Only after review, deploy the follow-up migration to production through the team's approved release process.

Official guidance: [Supabase database migrations](https://supabase.com/docs/guides/deployment/database-migrations), [CLI migration repair](https://supabase.com/docs/reference/cli/supabase-migration-repair).

## Follow-up migration SQL (after baseline)

The following is the intended narrow correction. It is documented here for review; it has **not** been applied to production or committed as a migration because the baseline must be generated first.

```sql
-- The current trigger is incorrectly attached to profiles, which has no role column.
drop trigger if exists prevent_profile_role_change on public.profiles;

create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.role is distinct from new.role
     and (select auth.uid()) is not null then
    raise exception 'Role cannot be changed by the user';
  end if;

  return new;
end;
$function$;

drop trigger if exists prevent_user_role_change on public.user_roles;

create trigger prevent_user_role_change
before update of role on public.user_roles
for each row
execute function public.prevent_role_change();

revoke execute on function public.handle_new_user()
  from public, anon, authenticated;

revoke execute on function public.prevent_role_change()
  from public, anon, authenticated;
```

The migration must be tested against the actual function owner/trigger behavior. Do not revoke authenticated execution from `review_vendor_verification` unless the application call path is redesigned; its internal admin authorization is essential.

## Completion gates

- [x] Correct Supabase project identified.
- [x] Live public schema and RLS status inspected.
- [x] Live functions, trigger, Storage bucket and policies inspected.
- [x] Supabase security/performance issues retrieved.
- [x] Repository schema evidence updated to distinguish live facts from PRD target.
- [ ] CLI-generated baseline migration committed.
- [ ] Remote migration history initialized after explicit review.
- [ ] Role-guard/grant correction committed as a follow-up migration.
- [ ] Migrations tested on disposable/staging database.
- [ ] RLS and authorization regression tests pass.
- [ ] Production migration deployment approved and verified.

**Status:** audit and repo documentation are updated; executable migration work remains gated on a genuine CLI-generated baseline. No production DDL has been applied.


## PRD authority confirmed — vendor approval is the only role-promotion path

Decision recorded: follow Technical PRD v1.0 strictly. The PRD's section 7 is explicit: **new public signup → CUSTOMER; vendor selling access → requires approved vendor; ADMIN → trusted administrative/database operation only.** Sections 20, 28 and 29 also require database-backed authorization, prohibit customer role escalation, prohibit vendor self-approval, and require non-admin approval attempts to fail.

The live trigger currently violates this requirement: `handle_new_user()` reads the user-editable `raw_user_meta_data.registration_intent` and inserts `vendor` for a public vendor-intent signup. The default on `user_roles.role` is already `customer`, so the trigger's metadata-based override is unnecessary and unsafe.

The approved target behavior is:

1. Every Auth signup creates a `customer` role, regardless of `registration_intent`. Registration intent may be retained as non-authoritative onboarding context only.
2. A customer who chooses the vendor path can submit a vendor/store application and private verification documents while still holding the customer role. Application submission is not selling permission.
3. The application and store remain pending and are not publicly discoverable as active vendors.
4. Only the existing admin-authorized review operation may approve an application. In the same database transaction it must mark the verification approved, activate the store, and promote the applicant's `user_roles.role` to `vendor`.
5. Rejection must not grant vendor privileges. A vendor must not be able to approve their own application; a non-admin must not be able to approve any application.
6. Admin role assignment remains outside public signup and must use a trusted administrative/database operation.

### Required migration and application consequences

The role correction cannot be implemented as a one-line trigger change. The live policies currently require `user_roles.role = 'vendor'` to insert a store and submit a verification application. Those policies would block the PRD-required customer-first application flow. The coordinated, reviewed migration must therefore:

- change `handle_new_user()` to always insert `customer`;
- permit an authenticated customer to create and submit only their own pending vendor application/store, with ownership and pending-state checks;
- keep product creation, inventory management, vendor order access and other selling operations restricted to approved vendor accounts (and, where applicable, an active store);
- extend the admin-only approval RPC so approval and vendor-role promotion occur atomically;
- retain a self-role-change guard on `user_roles`, not `profiles`, while allowing the trusted admin approval function to promote another user's role;
- revoke direct Data API execution of trigger-only functions from `PUBLIC`, `anon` and `authenticated`, without breaking trigger invocation;
- test customer, applicant, approved vendor, rejected applicant and admin permissions against RLS and server-side guards.

The current `review_vendor_verification()` RPC already checks the caller's admin role and locks a pending application, but it currently only updates verification/store status; it does **not** promote the applicant to vendor. The current vendor application INSERT policy also requires an existing vendor role. Both are PRD mismatches that must be corrected together.

Do not grant vendor role at application submission, do not use user-editable Auth metadata as authorization, and do not loosen policies to all authenticated users without ownership, state and role predicates.

### Migration ordering and safety

The genuine live-schema baseline is still required before the follow-up correction can be finalized. The migration history is absent, and the Supabase CLI is unavailable in the remote repository-editing environment. Therefore no hand-authored baseline or guessed migration filename will be committed. First generate and review the baseline with the Supabase CLI workflow above; then create the corrective migration with `supabase migration new <descriptive_name>`, implement the coordinated changes above, and validate them on a disposable/staging database before any production deployment.

This PRD decision resolves the earlier role-flow question. It does not authorize a direct production schema change. No production DDL or data has been changed.
