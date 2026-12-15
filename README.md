# Verivo

Verivo is a multi-vendor marketplace for discovering products from verified
vendors. Vendors can apply for verification, manage a store, and maintain
product listings. Customers can browse the storefront, while administrators
review vendor applications.

## Requirements

- Node.js 20.19 or newer
- pnpm 10 (repository package manager: pnpm 10.33.2)
- A Supabase project configured for the application

## Local setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create `.env.local` in the repository root and provide the required
   Supabase values:

   | Variable | Required | Placeholder |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Yes | `https://your-project.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | `your-supabase-publishable-key` |

   Use values from your own Supabase project. Do not commit `.env.local` or
   share real credentials. The variables above are public client configuration,
   not service-role credentials.

3. Start the development server:

   ```bash
   pnpm dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Roles and access

The application recognizes three database roles:

- **Customer** — shops the storefront and accesses `/customer/dashboard`.
- **Vendor** — creates a store, applies for business verification, and manages
  products from `/vendor/dashboard`.
- **Admin** — reviews vendor applications at `/admin/vendors` and uses the
  `/admin/dashboard`.

Public signup can express a customer or vendor registration intent. It stores
that intent in Supabase auth user metadata as `registration_intent`; it does
not grant an authorization role. The app reads the authoritative role from
the `user_roles` table. Role row creation and admin assignment are not
implemented in this repository and must be configured outside the signup
flow.

## Main routes

| Audience | Routes |
| --- | --- |
| Everyone | `/`, `/products`, `/products/[productsId]`, `/login`, `/register`, `/signup`, `/forgot-password` |
| Customer | `/customer/dashboard` |
| Vendor | `/vendor/dashboard`, `/vendor/onboarding`, `/vendor/verification`, `/vendor/dashboard/products`, `/vendor/dashboard/products/new`, `/vendor/dashboard/products/[productId]/edit` |
| Admin | `/admin/dashboard`, `/admin/vendors`, `/admin/vendors/[id]/document` |

Vendor product API routes are under `/api/vendor/products`.

## Development checks

Run the same checks locally that the CI workflow runs:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Install dependencies with `pnpm install --frozen-lockfile` when reproducing CI.

## Current gaps

No separate product requirements document was found in the repository. Based
on the current implementation:

- Customer order placement, cart/checkout, and payment processing are not
  implemented; the customer dashboard describes order features but does not
  connect order data.
- Admin order management and the verification route linked by dashboard UI
  are not implemented as pages; the available review queue is
  `/admin/vendors`.
- No migrations or database setup scripts are included. Tables, the review
  RPC, storage bucket, and their security rules must exist in the Supabase
  project and cannot be provisioned from this repository.
- Admin role assignment and initial role provisioning are not handled by
  public signup or by code in this repository.
- The actual Supabase schema, RLS policies, RPC definition, Storage bucket
  configuration, and triggers have not been verified by repository inspection.

See [docs/schema.md](./docs/schema.md) for database evidence,
[docs/domain-states.md](./docs/domain-states.md) for status values currently
used by the app, and [docs/foundation-readiness.md](./docs/foundation-readiness.md)
for the Build 0.1 audit and outstanding verification requirements.


## Supabase database migrations

The live Supabase schema has been inspected, but this repository does not yet contain a CLI-generated baseline migration. Do not run schema DDL manually or push a guessed baseline to the existing project.

- [Database migration audit and recovery plan](docs/database-migration-audit.md)
- [Supabase migration runbook](supabase/README.md)
- [Verified live schema evidence](docs/schema.md)

The baseline must be generated from the connected live project with the Supabase CLI, reviewed, and recorded as applied before future migrations are deployed.