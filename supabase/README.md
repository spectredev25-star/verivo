# Supabase project workflow

Verivo's connected Supabase project ref is `hsrsdxhimccgvuuelrgy` (`Verivo`).

## Migration source of truth

- SQL migrations belong in `supabase/migrations/`.
- Never commit credentials, access tokens, database URLs or `.env` files.
- Never replay an initial baseline against the existing production schema.
- Never invent a baseline from application queries or an incomplete catalog extract.
- Existing Build 0.1 migration history must be preserved.

## Existing migration history

The live project records these migrations, and matching SQL files are present in the repository:

```text
20261215174603_prd_customer_first_vendor_approval
20261215174651_vendor_role_and_store_audit_trail
20261215181647_audit_vendor_verification_review
```

The original foundation schema is still missing a verified CLI-generated baseline. Build 0.2 adds a follow-up access-control migration; it is not a replacement for the original schema baseline.

## Local workflow

On a trusted development machine with Supabase CLI and Docker:

```bash
supabase --version
supabase init
supabase link --project-ref hsrsdxhimccgvuuelrgy
supabase migration list --remote
supabase db pull --remote
```

Review the generated baseline carefully against the live schema before accepting any prompt to record it in remote migration history. This updates live migration metadata, not application tables. Do not run `supabase db push` with the baseline against the already-provisioned production database.

For new changes:

```bash
supabase migration new descriptive_change_name
supabase db reset
supabase migration list
```

Test migrations against a disposable/staging project before deployment. The Build 0.2 SQL regression assertions are under `supabase/tests/`.

## Build 0.2 deployment boundary

The feature-branch access-control migration has not been applied to production. Review the SQL, run the SQL regression assertions and JWT-based role tests in staging, verify application CI, and obtain explicit production deployment approval before applying it.
