# Verivo admin role provisioning

## Security boundary

Public registration always creates a `customer`. Signup metadata, profile fields, browser state, and client-side requests must never grant `admin`.

Admin assignment is a trusted operator action against `public.user_roles`. Never expose the Supabase `service_role` key or a privileged database credential to browser code, public API routes, or client-side environment variables.

## Controlled provisioning procedure

1. Confirm the intended administrator's Auth account exists and verify the account identity through the organization's approved process.
2. Obtain the immutable Auth UUID from the Supabase Dashboard. Do not identify the account by a mutable display name or email alone.
3. Have a second authorized operator verify the UUID and intended access level.
4. Use an authorized database-owner session in the Supabase SQL Editor.
5. Run the following transaction after replacing the placeholder with the verified UUID:

```sql
begin;

select id, email
from auth.users
where id = '<VERIFIED_AUTH_USER_UUID>'::uuid;

update public.user_roles
set role = 'admin'::public.app_role
where user_id = '<VERIFIED_AUTH_USER_UUID>'::uuid
  and role is distinct from 'admin'::public.app_role;

select ur.user_id, u.email, ur.role
from public.user_roles ur
join auth.users u on u.id = ur.user_id
where ur.user_id = '<VERIFIED_AUTH_USER_UUID>'::uuid;

commit;
```

6. Confirm the role change appears in `public.audit_events`.
7. Require the administrator to sign out and sign back in so their session is refreshed, then verify access to the admin area.

If the identity lookup returns no row, stop and roll back. Do not create a role row for an unknown UUID.

## Operational controls

- Limit SQL Editor and database-owner access to named operators.
- Require a second-person review for every admin grant or removal.
- Record the reason, approver, and change ticket in the organization's access-management log.
- Review the admin roster periodically and remove access promptly when no longer required.
- Never run this operation from public signup, vendor onboarding, or a general-purpose client action.
- Never store database passwords, service-role keys, or access tokens in this document or the repository.

The role-change trigger blocks ordinary authenticated users from changing their own role. The trusted SQL Editor operation runs outside an end-user JWT context. The role-change audit trigger records the transition; its `actor_user_id` may be null for this operator path, so retain the external operator/change-ticket log as identity evidence.
