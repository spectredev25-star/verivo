-- Run after applying the Build 0.2 access-control migration in a disposable
-- or staging database. These assertions inspect grants and policy presence;
-- they do not replace authenticated JWT/RLS integration tests.

do $test$
declare
  v_table text;
begin
  foreach v_table in array array[
    'public.profiles',
    'public.addresses',
    'public.user_roles',
    'public.stores',
    'public.vendor_verifications',
    'public.categories',
    'public.products',
    'public.product_images',
    'public.audit_events'
  ]
  loop
    if has_table_privilege('anon', v_table, 'TRUNCATE')
       or has_table_privilege('authenticated', v_table, 'TRUNCATE') then
      raise exception 'Unexpected TRUNCATE privilege remains on %', v_table;
    end if;
  end loop;


  if exists (
    select 1
    from pg_default_acl d
    cross join lateral aclexplode(d.defaclacl) a
    where d.defaclrole = (select oid from pg_roles where rolname = 'postgres')
      and d.defaclnamespace = (select oid from pg_namespace where nspname = 'public')
      and d.defaclobjtype = 'r'
      and a.grantee in (
        select oid from pg_roles where rolname in ('anon', 'authenticated')
      )
  ) then
    raise exception 'Postgres default table privileges still grant access to API roles';
  end if;

  if exists (
    select 1
    from pg_default_acl d
    cross join lateral aclexplode(d.defaclacl) a
    where d.defaclrole = (select oid from pg_roles where rolname = 'postgres')
      and d.defaclnamespace = (select oid from pg_namespace where nspname = 'public')
      and d.defaclobjtype = 'f'
      and a.grantee in (
        0,
        (select oid from pg_roles where rolname = 'anon'),
        (select oid from pg_roles where rolname = 'authenticated')
      )
      and a.privilege_type = 'EXECUTE'
  ) then
    raise exception 'Postgres default function privileges still expose new functions';
  end if;

  if has_table_privilege('authenticated', 'public.user_roles', 'INSERT')
     or has_table_privilege('authenticated', 'public.user_roles', 'UPDATE')
     or has_table_privilege('authenticated', 'public.user_roles', 'DELETE') then
    raise exception 'Authenticated role has direct write access to user_roles';
  end if;

  if has_table_privilege('authenticated', 'public.audit_events', 'INSERT')
     or has_table_privilege('authenticated', 'public.audit_events', 'UPDATE')
     or has_table_privilege('authenticated', 'public.audit_events', 'DELETE') then
    raise exception 'Authenticated role has direct write access to audit_events';
  end if;

  if not has_table_privilege('anon', 'public.products', 'SELECT')
     or not has_table_privilege('anon', 'public.categories', 'SELECT')
     or not has_table_privilege('anon', 'public.product_images', 'SELECT')
     or not has_table_privilege('anon', 'public.stores', 'SELECT') then
    raise exception 'Anonymous active-catalogue SELECT grants are incomplete';
  end if;

  if not has_table_privilege('authenticated', 'public.stores', 'INSERT')
     or not has_table_privilege('authenticated', 'public.vendor_verifications', 'INSERT')
     or not has_table_privilege('authenticated', 'public.products', 'INSERT')
     or not has_table_privilege('authenticated', 'public.products', 'UPDATE')
     or not has_table_privilege('authenticated', 'public.products', 'DELETE') then
    raise exception 'Required authenticated application grants are missing';
  end if;


  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Admins can view all applicant profiles'
      and cmd = 'SELECT'
  ) or not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'stores'
      and policyname = 'Admins can view all stores'
      and cmd = 'SELECT'
  ) then
    raise exception 'Admin review detail SELECT policies are missing';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Applicants upload own pending store documents'
      and cmd = 'INSERT'
  ) then
    raise exception 'Pending applicant Storage upload policy is missing';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Approved vendors and admins view verification documents'
      and cmd = 'SELECT'
  ) then
    raise exception 'Approved vendor/admin Storage read policy is missing';
  end if;

  if has_function_privilege('anon', 'public.review_vendor_verification(uuid,text,text)', 'EXECUTE')
     or has_function_privilege('public', 'public.review_vendor_verification(uuid,text,text)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.review_vendor_verification(uuid,text,text)', 'EXECUTE') then
    raise exception 'Review RPC EXECUTE grants do not match the intended authenticated-only entry point';
  end if;


  if not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'audit_vendor_verification_review'
      and p.prosecdef
      and coalesce(array_to_string(p.proconfig, ','), '') like '%search_path=""%'
  ) then
    raise exception 'Verification audit trigger must be SECURITY DEFINER with an empty search_path';
  end if;

  if has_function_privilege('anon', 'public.handle_new_user()', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.handle_new_user()', 'EXECUTE')
     or has_function_privilege('public', 'public.handle_new_user()', 'EXECUTE') then
    raise exception 'Auth trigger function is exposed as an API function';
  end if;
end;
$test$;

select 'Build 0.2 access-control catalog assertions passed' as result;
