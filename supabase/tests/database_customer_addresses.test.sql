-- BUILD 2.2 customer address ownership, validation and default-address tests.
-- Run with: supabase test db
-- All fixtures are transactional and rolled back.

begin;

create schema if not exists extensions;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(18);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
(
  '81000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'build22-address-customer-a@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
),
(
  '81000000-0000-4000-8000-000000000002',
  'authenticated', 'authenticated', 'build22-address-customer-b@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
),
(
  '81000000-0000-4000-8000-000000000003',
  'authenticated', 'authenticated', 'build22-address-vendor@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
);

update public.user_roles
set role = 'vendor'::public.app_role
where user_id = '81000000-0000-4000-8000-000000000003';

insert into public.addresses (
  id, user_id, label, recipient_name, phone, address_line, address_line2,
  city, state, country, latitude, longitude, is_default
) values
(
  '82000000-0000-4000-8000-000000000001',
  '81000000-0000-4000-8000-000000000001',
  'Home', 'Ada Lovelace', '+234 801 234 5678', '12 Example Street', 'Flat 2',
  'Lokoja', 'Kogi', 'Nigeria', null, null, true
),
(
  '82000000-0000-4000-8000-000000000002',
  '81000000-0000-4000-8000-000000000001',
  'Work', 'Ada Lovelace', '+234 801 234 5678', '4 Market Road', null,
  'Lokoja', 'Kogi', 'Nigeria', 7.8023, 6.7333, false
),
(
  '82000000-0000-4000-8000-000000000003',
  '81000000-0000-4000-8000-000000000002',
  'Home', 'Grace Hopper', '+234 802 345 6789', '8 Other Street', null,
  'Lokoja', 'Kogi', 'Nigeria', null, null, true
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.addresses'::regclass),
  'RLS is enabled on the existing addresses table'
);

select ok(
  has_table_privilege('authenticated', 'public.addresses', 'SELECT')
  and has_table_privilege('authenticated', 'public.addresses', 'INSERT')
  and has_table_privilege('authenticated', 'public.addresses', 'UPDATE')
  and has_table_privilege('authenticated', 'public.addresses', 'DELETE')
  and not has_table_privilege('anon', 'public.addresses', 'SELECT')
  and not has_table_privilege('authenticated', 'public.addresses', 'TRUNCATE'),
  'Only authenticated sessions receive required row-level address operations'
);

select ok(
  has_function_privilege('authenticated', 'public.set_customer_default_address(uuid)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.set_customer_default_address(uuid)', 'EXECUTE')
  and not has_function_privilege('public', 'public.set_customer_default_address(uuid)', 'EXECUTE'),
  'Default-address RPC is explicitly granted to authenticated sessions only'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '81000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"81000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select is(
  (select count(*)::integer from public.addresses),
  2,
  'Customer A can read both of their own addresses'
);

select is(
  (select count(*)::integer from public.addresses where user_id = '81000000-0000-4000-8000-000000000002'),
  0,
  'Customer A cannot read Customer B address'
);

select is(
  (select address_line2 from public.addresses where id = '82000000-0000-4000-8000-000000000001'),
  'Flat 2',
  'Optional second address line is stored'
);

select lives_ok(
  $$select public.set_customer_default_address('82000000-0000-4000-8000-000000000002')$$,
  'Customer A can designate their own address as default'
);

select is(
  (select count(*)::integer from public.addresses where is_default),
  1,
  'Changing the default leaves exactly one visible default for Customer A'
);

select is(
  (select id from public.addresses where is_default),
  '82000000-0000-4000-8000-000000000002'::uuid,
  'The selected address becomes the default'
);

select throws_ok(
  $$select public.set_customer_default_address('82000000-0000-4000-8000-000000000003')$$,
  'P0001', 'Address not found',
  'Customer A cannot designate Customer B address as default'
);

select throws_ok(
  $$update public.addresses
    set user_id = '81000000-0000-4000-8000-000000000002'
    where id = '82000000-0000-4000-8000-000000000002'$$,
  '42501', 'new row violates row-level security policy for table "addresses"',
  'Customer cannot transfer an owned address to another account'
);

select throws_ok(
  $$insert into public.addresses (
    user_id, label, recipient_name, phone, address_line, city, state, country,
    latitude, longitude, is_default
  ) values (
    '81000000-0000-4000-8000-000000000001', 'Bad coordinates', 'Ada Lovelace',
    '+234 801 234 5678', '1 Example Road', 'Lokoja', 'Kogi', 'Nigeria',
    7.8, null, false
  ) returning id$$,
  '23514', null,
  'Database rejects an incomplete latitude/longitude pair'
);

select throws_ok(
  $$insert into public.addresses (
    user_id, label, recipient_name, phone, address_line, city, state, country, is_default
  ) values (
    '81000000-0000-4000-8000-000000000001', 'Bad phone', 'Ada Lovelace',
    'not-a-phone', '1 Example Road', 'Lokoja', 'Kogi', 'Nigeria', false
  ) returning id$$,
  '23514', null,
  'Database rejects an invalid contact number'
);

select throws_ok(
  $$update public.addresses
    set is_default = true
    where id = '82000000-0000-4000-8000-000000000001'$$,
  '23505', null,
  'Unique partial index prevents two default addresses for one customer'
);

select lives_ok(
  $$update public.addresses
    set recipient_name = 'Ada Byron', updated_at = now() - interval '1 day'
    where id = '82000000-0000-4000-8000-000000000002'$$,
  'Customer can edit an owned address'
);

select is(
  (select recipient_name from public.addresses where id = '82000000-0000-4000-8000-000000000002'),
  'Ada Byron',
  'Owned address changes are persisted'
);

select lives_ok(
  $$delete from public.addresses where id = '82000000-0000-4000-8000-000000000002'$$,
  'Customer can delete an owned address'
);

select is(
  (select count(*)::integer from public.addresses),
  1,
  'Address deletion leaves the other owned address intact'
);

reset role;
select * from finish();
rollback;
