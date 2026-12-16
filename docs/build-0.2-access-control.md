# BUILD 0.2 — Database access-control foundation

**Scope:** access-control hardening and database authorization tests for the existing Verivo Supabase project.  
**Canonical identity:** Supabase Auth (auth.users).  
**Canonical application role:** public.user_roles.role (customer, vendor, admin).  
**Profile data:** public.profiles, keyed by the Auth user UUID.  
**Store ownership:** public.stores.owner_id references the Auth user UUID.

## Scope decision

This build does not recreate or reset the database and does not attempt to reconstruct an initial migration baseline. The corrective migration is written against the existing Verivo schema and preserves current rows, tables, enum values, policies, triggers, and workflows. It must be reviewed against the connected project before deployment.

## Role lifecycle

| Identity state | Database role | Capabilities |
| --- | --- | --- |
| Public signup | customer | Customer account; may create a pending store and submit a vendor application. |
| Approved applicant | vendor | Vendor capabilities are granted only after the administrator review RPC approves the application and activates the store. |
| Trusted operator | admin | Administrative review and audit visibility. Admin provisioning is a trusted database-operator task, never a public signup option. |

Authorization must use public.user_roles, not raw_user_meta_data, editable profile fields, client state, or frontend route visibility. The Auth trigger may read raw_user_meta_data.full_name as profile display data, but never as an authorization source.

## Database privilege model

RLS and SQL privileges are separate controls. The existing database granted anon and authenticated broad table privileges, including TRUNCATE, REFERENCES, TRIGGER, and (on PostgreSQL 17) MAINTAIN. TRUNCATE bypasses RLS. The BUILD 0.2 migration revokes broad grants and explicitly restores only the operations supported by the current policies.

| Table | anon | authenticated |
| --- | --- | --- |
| categories | SELECT | SELECT |
| products | SELECT | SELECT, INSERT, UPDATE, DELETE |
| product_images | SELECT | SELECT, INSERT, DELETE |
| stores | SELECT | SELECT, INSERT, UPDATE |
| profiles | none | SELECT |
| addresses | none | SELECT, INSERT, DELETE |
| user_roles | none | SELECT |
| vendor_verifications | none | SELECT, INSERT |
| audit_events | none | SELECT |

The RLS policies remain the row-level authority within each granted operation. The service role and database owner privileges are not modified by this migration. No client role receives table-level TRUNCATE, REFERENCES, or TRIGGER privileges.

## Vendor verification document access

The vendor-documents bucket remains private and retains the current 10 MiB limit and PDF/JPEG/PNG MIME allow-list.

- A customer/applicant can upload to their own user-ID folder when they have a pending store.
- A customer cannot read or download verification documents, including documents they uploaded.
- An approved vendor can read only documents inside their own user-ID folder, and only while their store is active and their database role is vendor.
- An administrator can read all documents for review.
- No public or anonymous document read policy is created.

Storage authorization is enforced by policies on storage.objects; a private bucket alone is not sufficient.

## Administrative role provisioning

1. Verify the person's identity and obtain their exact Supabase Auth user UUID from the trusted Supabase Dashboard.
2. Confirm the target user exists and currently has a customer role. Do not use registration metadata or client-provided role values.
3. In the Supabase SQL Editor under a trusted project-owner session, run the following transaction with the verified UUID substituted as a UUID literal:

```sql
begin;

do $provision_admin$
declare
  target_user_id uuid := '00000000-0000-0000-0000-000000000000';
  changed_rows integer;
begin
  update public.user_roles
  set role = 'admin'::public.app_role
  where user_id = target_user_id
    and role = 'customer'::public.app_role;

  get diagnostics changed_rows = row_count;

  if changed_rows <> 1 then
    raise exception 'Admin provisioning aborted: expected exactly one customer role row, changed %', changed_rows;
  end if;
end;
$provision_admin$;

commit;
```

4. Verify the role using a read-only query:

```sql
select ur.user_id, au.email, ur.role, ur.created_at
from public.user_roles ur
join auth.users au on au.id = ur.user_id
where ur.user_id = '00000000-0000-0000-0000-000000000000';
```

5. Confirm the role transition is present in public.audit_events. Do not expose the SQL Editor or service-role credentials to application clients.

Vendor promotion is different: it must occur only through public.review_vendor_verification(uuid,text,text), whose SECURITY DEFINER body checks auth.uid() against the database-backed admin role and performs approval, role promotion, store activation, and audit-triggered changes atomically. Do not grant authenticated users direct UPDATE/INSERT/DELETE access to public.user_roles or direct UPDATE access to public.vendor_verifications.

## Authorization regression tests

Run the SQL test suite with a local Supabase stack:

```bash
supabase test db
```

The test file creates disposable Auth users and fixture rows inside a transaction, impersonates separate authenticated identities using JWT claim settings, and rolls everything back. It covers:

1. Signup metadata cannot grant vendor or admin.
2. Customer A cannot read Customer B's addresses.
3. A customer cannot read their own uploaded verification document.
4. Customer A cannot promote themselves to admin.
5. A customer cannot approve their own application.
6. Vendor A cannot read Vendor B's verification records.
7. An approved vendor can read their own document.
8. Vendor A cannot read Vendor B's document.
9. A vendor cannot approve their own vendor record.
10. A non-admin cannot perform administrative review.
11. An admin can read all verification documents.
12. anon cannot TRUNCATE application tables.
13. authenticated cannot TRUNCATE application tables.

The tests use the standard Supabase-supported pgTAP extension. The extension is enabled by the test file; it is not required by the production application.

## Application integration alignment

This branch aligns the existing Next.js onboarding flow with the customer-first database lifecycle:

- Authenticated customers can reach the onboarding and verification pages; the shared vendor layout no longer blocks applicants before approval.
- Store creation requires the customer role and redirects to verification.
- Verification submission requires a customer role and a pending store, matching the database INSERT policy.
- The verification page supports customer applicants and already-approved vendors.
- Product creation pages retain a vendor-role check; product write APIs continue to require an active vendor store.
- The upload validator and form accept only PDF, JPEG, and PNG, matching the private Storage bucket MIME allow-list.

The database remains the final authorization boundary. Page guards are usability controls, not substitutes for RLS or Storage policies.

## Deployment and acceptance gates

- Apply the reviewed migration to a disposable/staging database first.
- Run the SQL authorization suite and require all tests to pass.
- Run repository CI: typecheck, lint, unit tests, and production build.
- Verify the six required security cases against real Postgres RLS behavior.
- Confirm signup, store creation, document upload, admin approval/rejection, and product management remain functional.
- Only then deploy the migration to the production project.

No destructive schema operation, table reset, or RLS disablement is part of BUILD 0.2.
