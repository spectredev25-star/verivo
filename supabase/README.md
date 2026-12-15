# Supabase project workflow

Verivo's connected Supabase project ref is `hsrsdxhimccgvuuelrgy` (`Verivo`).

## Migration source of truth

- SQL migrations belong in `supabase/migrations/`.
- Do not commit credentials, access tokens, database URLs or `.env` files.
- Never use `db push` to replay an initial baseline against the existing production schema.
- Never create a baseline from inferred application queries. Generate it from the live database and review it.

## Existing project bootstrap

The current project has no `supabase_migrations.schema_migrations` history table and the repository has no baseline migration. The live database already contains application tables, functions, RLS policies, triggers and Storage policies.

Follow [the database migration audit](../docs/database-migration-audit.md) before linking or changing migration history.

Typical reviewed workflow:

```bash
supabase --version
supabase init
supabase link --project-ref hsrsdxhimccgvuuelrgy
supabase migration list --remote
supabase db pull --remote
```

Review the generated SQL before accepting the CLI prompt to record the baseline in remote migration history. That history update is a live-project metadata change. Do not push the baseline SQL to production.

For subsequent schema changes:

```bash
supabase migration new descriptive_change_name
supabase db reset
supabase migration list
```

Test each change against a disposable/staging project before deploying it. Consult the audit document for the first required follow-up correction.
