# Local quality checks

Run these commands from the repository root before opening a pull request.

## Prerequisites

- Node.js 22
- pnpm 10.33.2 (the version declared by `packageManager` in `package.json`)

Install the locked dependencies:

```bash
pnpm install --frozen-lockfile
```

## Verification commands

Run the same checks used by GitHub Actions:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

- `lint` runs ESLint.
- `typecheck` runs Next.js type generation followed by TypeScript with `--noEmit`.
- `test` runs Vitest once in CI mode (the package script uses `vitest run`).
- `build` creates the production Next.js build.

For interactive test development, use `pnpm test:watch`.

## Test placement

Vitest discovers files matching `tests/**/*.test.ts`, as configured in
`vitest.config.ts`. Keep tests grouped by the application domain or module
they exercise, using descriptive names (for example,
`tests/product-validation.test.ts` for product API validation and
`tests/vendor-verification-validation.test.ts` for vendor document validation).

Database-level pgTAP tests under `supabase/tests` are separate from Vitest;
they require a configured Supabase/Postgres test environment and are not
silently treated as unit tests by this workflow.

## CI behavior and secrets

The single `CI` workflow runs for every pull request and for pushes to
`main`. Dependency installation is frozen against `pnpm-lock.yaml`.
Each verification command is a normal required step: a non-zero exit code
fails the job and prevents the workflow from reporting success.

The current lint, typecheck, unit-test, and build commands do not require
application secrets. Do not add Supabase service-role keys, database
passwords, or other deployment secrets to this workflow. If a future test
genuinely needs credentials, use GitHub Actions encrypted secrets or
environment-scoped secrets and expose only the minimum required values to
that specific step. Never print secrets or enable shell tracing around them.
