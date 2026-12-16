# Verivo live schema export

This workflow exports the current application-owned `public` schema from the linked
Supabase database without applying SQL or changing the migration ledger.

## One-time repository setup

Add a GitHub Actions repository secret named `SUPABASE_DB_URL` containing the
database connection URI copied from the Supabase dashboard's database connection
settings. Use a secure connection string; do not paste it into source files, issues,
pull requests, workflow inputs, or chat.

The secret is consumed only as an environment variable by the manually triggered
workflow. It is not printed or uploaded as an artifact.

## Run and review

1. Open **Actions → Export Verivo database schema → Run workflow** on this branch.
2. Download the `verivo-live-public-schema` artifact from the completed run.
3. Review the SQL before adding it as the initial baseline migration.
4. Rebuild a disposable database from the baseline plus subsequent migrations and
   compare its schema, constraints, indexes, functions, triggers, policies, and grants
   against the source project.

The export intentionally excludes production data. Supabase-managed `auth`,
`storage`, and extension-owned schemas are not treated as application-owned schema
by this workflow. Storage bucket configuration and policies therefore require a
separate explicit review; do not assume this artifact captures them.

## Safety boundaries

- The workflow is manual; it does not run on pushes or pull requests.
- It has read-only GitHub permissions and only executes `supabase db dump`.
- It does not run `db pull`, `db push`, `migration repair`, or any reset command.
- The artifact expires after seven days.
- Never use a production dump as a seed file. Never include user, vendor, or customer data
  in the baseline migration.
