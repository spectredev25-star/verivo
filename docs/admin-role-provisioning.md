# Verivo admin role provisioning

## Security boundary

Public registration must always create a `customer`. Neither signup metadata, profile fields, browser state, nor a client-side request may grant `admin`.

Admin assignment is a trusted operator action against the canonical `public.user_roles` table. Never expose the Supabase `service_role` key or a privileged database credential to browser code, a public API route, or a client-side environment variable.

## Controlled provisioning procedure

1. Confirm the intended administrator's account exists in Supabase Auth and verify the account identity through the organization's approved process.
2. Obtain the user's immutable Auth UUID from the Supabase Dashboard. Do not identify the account by a mutable display name.
3. Have a second authorized operator verify the UUID and intended access level.
4. Open the project's Supabase SQL Editor using an authorized database-owner account. Do not use an application session.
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

-- Confirm exactly the intended account now has the admin role.
select ur.user_id, u.email, ur.role
from public.user_roles ur
join auth.users u on u.id = ur.user_id
where ur.user_id = '<VERIFIED_AUTH_USER_UUID>'::uuid;

commit;
```

6. Confirm the role change appears in `public.audit_events`.
7. Require the new administrator to sign out and sign back in so their session is refreshed, then verify access to the admin area.

If the initial identity lookup returns no row, stop and roll back. Do not create a role row for an unknown UUID.

## Operational controls

- Limit SQL Editor and database-owner access to named operators.
- Require a second-person review for every admin grant or removal.
- Record the reason, approver and change ticket in the organization's access-management log.
- Review the admin roster periodically and remove access promptly when no longer required.
- Never run this operation from public signup, a vendor workflow, or a general-purpose client action.
- Do not store database passwords, service-role keys or access tokens in this document or the repository.

The database role-change trigger blocks ordinary authenticated users from changing their own role. The trusted SQL Editor operation runs outside an end-user JWT context; the role-change audit trigger records the role transition. The audit row's `actor_user_id` may be null for this operator path, so retain the external operator/change-ticket log as the identity evidence.
