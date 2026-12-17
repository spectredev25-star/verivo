-- Verivo BUILD 0.2 database authorization regression tests.
-- Run with: supabase test db
-- Fixtures are inserted inside a transaction and rolled back; no test users,
-- addresses, stores, verification records, or Storage objects persist.

begin;

create schema if not exists extensions;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

-- Probe future-object defaults as the migration owner. The enclosing test
-- transaction rolls these objects back after all privilege assertions.
create table public.build02_acl_probe_table_20261216 (id bigint);
create sequence public.build02_acl_probe_sequence_20261216;
create function public.build02_acl_probe_function_20261216()
returns integer
language sql
immutable
as $function$ select 1 $function$;

select plan(50);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
(
  '10000000-0000-0000-0000-000000000001',
  'authenticated', 'authenticated', 'build02-customer-a@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}',
  '{"full_name":"Build 0.2 Customer A","role":"admin","registration_intent":"vendor"}',
  now(), now()
),
(
  '10000000-0000-0000-0000-000000000002',
  'authenticated', 'authenticated', 'build02-customer-b@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}',
  '{"full_name":"Build 0.2 Customer B"}', now(), now()
),
(
  '10000000-0000-0000-0000-000000000003',
  'authenticated', 'authenticated', 'build02-vendor-a@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}',
  '{"full_name":"Build 0.2 Vendor A"}', now(), now()
),
(
  '10000000-0000-0000-0000-000000000004',
  'authenticated', 'authenticated', 'build02-vendor-b@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}',
  '{"full_name":"Build 0.2 Vendor B"}', now(), now()
),
(
  '10000000-0000-0000-0000-000000000005',
  'authenticated', 'authenticated', 'build02-admin@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}',
  '{"full_name":"Build 0.2 Admin"}', now(), now()
);

-- Test fixtures are provisioned by the database owner, not through public APIs.
update public.user_roles
set role = 'vendor'::public.app_role
where user_id in (
  '10000000-0000-0000-0000-000000000003',
  '10000000-0000-0000-0000-000000000004'
);

update public.user_roles
set role = 'admin'::public.app_role
where user_id = '10000000-0000-0000-0000-000000000005';

insert into public.addresses (
  id, user_id, label, recipient_name, phone, address_line, city, state
) values
(
  '40000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  'Home', 'Customer A', '+2348000000001', '1 Test Road', 'Lokoja', 'Kogi'
),
(
  '40000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000002',
  'Home', 'Customer B', '+2348000000002', '2 Test Road', 'Lokoja', 'Kogi'
);

insert into public.stores (
  id, owner_id, name, slug, status
) values
(
  '20000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000003',
  'Build 02 Vendor A', 'build-02-vendor-a', 'active'
),
(
  '20000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000004',
  'Build 02 Vendor B', 'build-02-vendor-b', 'active'
),
(
  '20000000-0000-0000-0000-000000000003',
  '10000000-0000-0000-0000-000000000001',
  'Build 02 Customer A Pending Store', 'build-02-customer-a', 'pending'
);

insert into public.products (
  id, store_id, name, slug, price, currency, stock_quantity, status
) values
(
  '50000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'Build 1.1 Vendor A Product', 'build-11-vendor-a-product', 2500, 'NGN', 5, 'active'
),
(
  '50000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000002',
  'Build 1.1 Vendor B Product', 'build-11-vendor-b-product', 3500, 'NGN', 5, 'active'
),
(
  '50000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000001',
  'Build 1.1 Out of Stock Product', 'build-11-out-of-stock-product', 4500, 'NGN', 0, 'active'
);

insert into public.product_images (product_id, image_url, alt_text, display_order)
values (
  '50000000-0000-0000-0000-000000000003',
  '10000000-0000-0000-0000-000000000003/50000000-0000-0000-0000-000000000003/out-of-stock.jpg',
  'Out of stock product image',
  0
);

insert into public.vendor_verifications (
  id, store_id, submitted_by, status, business_name, document_path
) values
(
  '30000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000003',
  'approved', 'Vendor A', '10000000-0000-0000-0000-000000000003/20000000-0000-0000-0000-000000000001/document.pdf'
),
(
  '30000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000004',
  'approved', 'Vendor B', '10000000-0000-0000-0000-000000000004/20000000-0000-0000-0000-000000000002/document.pdf'
),
(
  '30000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000003',
  '10000000-0000-0000-0000-000000000001',
  'pending', 'Customer A Applicant', '10000000-0000-0000-0000-000000000001/20000000-0000-0000-0000-000000000003/document.pdf'
);

insert into storage.objects (bucket_id, name, owner, owner_id)
values
(
  'vendor-documents',
  '10000000-0000-0000-0000-000000000001/20000000-0000-0000-0000-000000000003/document.pdf',
  '10000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001'
),
(
  'vendor-documents',
  '10000000-0000-0000-0000-000000000003/20000000-0000-0000-0000-000000000001/document.pdf',
  '10000000-0000-0000-0000-000000000003',
  '10000000-0000-0000-0000-000000000003'
),
(
  'vendor-documents',
  '10000000-0000-0000-0000-000000000004/20000000-0000-0000-0000-000000000002/document.pdf',
  '10000000-0000-0000-0000-000000000004',
  '10000000-0000-0000-0000-000000000004'
);

-- Signup metadata must never choose an elevated role.
select is(
  (select role::text from public.user_roles
   where user_id = '10000000-0000-0000-0000-000000000001'),
  'customer',
  'Public signup metadata cannot grant vendor or admin role'
);

-- Customer A: own private data only; no verification-document read access.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

select is(
  public.get_my_store_summary()->>'id',
  '20000000-0000-0000-0000-000000000003',
  'Customer can retrieve only their own pending store summary'
);

select ok(
  not (public.get_my_store_summary() ? 'owner_id')
  and not (public.get_my_store_summary() ? 'phone')
  and not (public.get_my_store_summary() ? 'address'),
  'Own-store summary omits private ownership and contact columns'
);

select throws_ok(
  'select public.consume_product_image_upload_rate_limit()',
  'P0001',
  'Vendor upload access required',
  'Customer role cannot consume vendor image upload allowance'
);

select is(
  (select count(*)::bigint from public.addresses
   where user_id = '10000000-0000-0000-0000-000000000002'),
  0::bigint,
  'Customer A cannot read Customer B private addresses'
);

select is(
  (select count(*)::bigint from storage.objects
   where bucket_id = 'vendor-documents'
     and name like '10000000-0000-0000-0000-000000000001/%'),
  0::bigint,
  'Customer cannot read their own uploaded verification document'
);

select throws_ok(
  ' update public.user_roles
     set role = ''admin''::public.app_role
     where user_id = ''10000000-0000-0000-0000-000000000001'' ',
  '42501',
  'permission denied for table user_roles',
  'Customer cannot promote themselves to admin'
);

select throws_ok(
  'select public.review_vendor_verification(
       ''30000000-0000-0000-0000-000000000003'',
       ''approved'',
       null
     )',
  'P0001',
  'Not authorized to review vendor applications',
  'Customer cannot approve their own vendor application'
);

select lives_ok(
  'insert into storage.objects (bucket_id, name, owner, owner_id)
     values (
       ''vendor-documents'',
       ''10000000-0000-0000-0000-000000000001/20000000-0000-0000-0000-000000000003/additional-document.pdf'',
       ''10000000-0000-0000-0000-000000000001'',
       ''10000000-0000-0000-0000-000000000001''
     )',
  'Applicant can upload into their own pending store folder'
);

select throws_ok(
  'insert into storage.objects (bucket_id, name, owner, owner_id)
     values (
       ''vendor-documents'',
       ''10000000-0000-0000-0000-000000000001/20000000-0000-0000-0000-000000000001/forged.pdf'',
       ''10000000-0000-0000-0000-000000000001'',
       ''10000000-0000-0000-0000-000000000001''
     )',
  '42501',
  'new row violates row-level security policy for table "objects"',
  'Applicant cannot upload into a different store folder'
);

-- Vendor A: own verification records and own documents only.
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);

select is(
  public.get_my_store_summary()->>'id',
  '20000000-0000-0000-0000-000000000001',
  'Vendor retrieves their own store summary through the owner-scoped RPC'
);

select ok(
  not has_function_privilege('anon', 'public.get_my_store_summary()', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.get_my_store_summary()', 'EXECUTE'),
  'Only authenticated API users can execute the owner-scoped store summary RPC'
);

select is(
  (select bool_and(public.consume_product_image_upload_rate_limit())
   from generate_series(1, 20)),
  true,
  'Vendor can upload twenty images within the ten-minute window'
);

select is(
  public.consume_product_image_upload_rate_limit(),
  false,
  'The twenty-first upload within ten minutes is rate limited'
);

select throws_ok(
  'insert into storage.objects (bucket_id, name, owner, owner_id)
   values (
     ''product-images'',
     ''10000000-0000-0000-0000-000000000003/50000000-0000-0000-0000-000000000001/direct-upload.jpg'',
     ''10000000-0000-0000-0000-000000000003'',
     ''10000000-0000-0000-0000-000000000003''
   )',
  '42501',
  'new row violates row-level security policy for table "objects"',
  'Vendor A cannot bypass backend image validation with direct Storage uploads'
);

select ok(
  not has_table_privilege('authenticated', 'public.product_images', 'INSERT')
  and not has_column_privilege('authenticated', 'public.product_images', 'image_url', 'INSERT')
  and not has_table_privilege('anon', 'public.product_images', 'INSERT'),
  'Client API roles cannot insert product image metadata directly'
);

reset role;
set local role service_role;

select lives_ok(
  'insert into storage.objects (bucket_id, name, owner, owner_id)
   values (
     ''product-images'',
     ''10000000-0000-0000-0000-000000000003/50000000-0000-0000-0000-000000000001/test-image.jpg'',
     ''10000000-0000-0000-0000-000000000003'',
     ''10000000-0000-0000-0000-000000000003''
   )',
  'Server-side service role can write validated product image objects'
);

select lives_ok(
  'insert into public.product_images (product_id, image_url, alt_text, display_order)
   values (
     ''50000000-0000-0000-0000-000000000001'',
     ''10000000-0000-0000-0000-000000000003/50000000-0000-0000-0000-000000000001/test-image.jpg'',
     ''Test product image'',
     0
   )',
  'Server-side service role can attach validated product image metadata'
);

reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);

select is(
  (select count(p.id)::bigint from public.products p
   where p.store_id = '20000000-0000-0000-0000-000000000001'),
  2::bigint,
  'Vendor can still read their own products after store column restrictions'
);

select is(
  (select count(pi.id)::bigint from public.product_images pi
   where pi.product_id = '50000000-0000-0000-0000-000000000001'),
  1::bigint,
  'Vendor can still read their own product image metadata'
);

reset role;
set local role authenticated;

select is(
  (select count(*)::bigint from public.vendor_verifications
   where submitted_by = '10000000-0000-0000-0000-000000000004'),
  0::bigint,
  'Vendor A cannot read Vendor B private verification records'
);

select is(
  (select count(*)::bigint from storage.objects
   where bucket_id = 'vendor-documents'
     and name like '10000000-0000-0000-0000-000000000003/%'),
  1::bigint,
  'Approved Vendor A can read only their own verification document'
);

select is(
  (select count(*)::bigint from storage.objects
   where bucket_id = 'vendor-documents'
     and name like '10000000-0000-0000-0000-000000000004/%'),
  0::bigint,
  'Vendor A cannot read Vendor B verification documents'
);

select throws_ok(
  ' select public.review_vendor_verification(
       ''30000000-0000-0000-0000-000000000001'',
       ''approved'',
       null
     ) ',
  'P0001',
  'Not authorized to review vendor applications',
  'Vendor cannot approve their own vendor record'
);

-- A different non-admin identity cannot invoke administrative review either.
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
set local role authenticated;

select ok(
  not has_column_privilege('anon', 'public.stores', 'owner_id', 'SELECT')
  and not has_column_privilege('anon', 'public.stores', 'phone', 'SELECT')
  and not has_column_privilege('anon', 'public.stores', 'address', 'SELECT')
  and not has_column_privilege('authenticated', 'public.stores', 'owner_id', 'SELECT')
  and not has_column_privilege('authenticated', 'public.stores', 'phone', 'SELECT')
  and not has_column_privilege('authenticated', 'public.stores', 'address', 'SELECT'),
  'Anonymous and authenticated API roles cannot select private store columns'
);

select ok(
  has_column_privilege('anon', 'public.stores', 'id', 'SELECT')
  and has_column_privilege('anon', 'public.stores', 'name', 'SELECT')
  and has_column_privilege('anon', 'public.stores', 'status', 'SELECT')
  and has_column_privilege('authenticated', 'public.stores', 'name', 'SELECT'),
  'Public catalogue roles retain the safe store columns required for discovery'
);

select throws_ok(
  'select * from public.get_admin_vendor_store_details(array[''20000000-0000-0000-0000-000000000001'']::uuid[])',
  'P0001',
  'Not authorized to read vendor contact details',
  'Non-admin cannot access the protected vendor contact details RPC'
);

select is(
  (select count(*)::bigint from public.profiles
   where id = '10000000-0000-0000-0000-000000000001'),
  0::bigint,
  'Non-admin cannot read another applicant profile'
);

select is(
  (select count(id)::bigint from public.stores
   where id = '20000000-0000-0000-0000-000000000003'),
  0::bigint,
  'Non-admin cannot read another applicant store'
);


select throws_ok(
  ' select public.review_vendor_verification(
       ''30000000-0000-0000-0000-000000000003'',
       ''rejected'',
       ''Not authorized test''
     ) ',
  'P0001',
  'Not authorized to review vendor applications',
  'Non-admin cannot perform administrative review'
);

-- Admin can read verification documents for review.
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000005', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);

select lives_ok(
  'select * from public.get_admin_vendor_store_details(array[''20000000-0000-0000-0000-000000000001'']::uuid[])',
  'Admin can retrieve vendor contact details through the protected RPC'
);

select is(
  (select count(*)::bigint from public.profiles
   where id = '10000000-0000-0000-0000-000000000001'),
  1::bigint,
  'Admin can read applicant profile details'
);

select is(
  (select count(id)::bigint from public.stores
   where id = '20000000-0000-0000-0000-000000000003'),
  1::bigint,
  'Admin can read pending store details'
);

select is(
  (select count(*)::bigint from storage.objects
   where bucket_id = 'vendor-documents'
     and name like '10000000-0000-0000-0000-00000000000%'),
  4::bigint,
  'Admin can read all vendor verification documents'
);

select lives_ok(
  ' select public.review_vendor_verification(
       ''30000000-0000-0000-0000-000000000003'',
       ''approved'',
       null
     ) ',
  'Admin can approve a customer vendor application'
);

reset role;

select is(
  (select role::text from public.user_roles
   where user_id = '10000000-0000-0000-0000-000000000001'),
  'vendor',
  'Admin approval promotes the applicant from customer to vendor'
);

select is(
  (select status from public.stores
   where id = '20000000-0000-0000-0000-000000000003'),
  'active',
  'Admin approval activates the applicant store'
);

select is(
  (select status from public.vendor_verifications
   where id = '30000000-0000-0000-0000-000000000003'),
  'approved',
  'Admin approval updates the verification application'
);

select ok(
  exists (
    select 1 from public.audit_events
    where target_id = '30000000-0000-0000-0000-000000000003'
      and action = 'vendor_verification.approved'
  ),
  'Admin approval creates an audit event'
);

select ok(
  not has_table_privilege('anon', 'public.products', 'TRUNCATE'),
  'Anonymous role cannot TRUNCATE application tables'
);

select ok(
  not has_table_privilege('authenticated', 'public.products', 'TRUNCATE'),
  'Authenticated role cannot TRUNCATE application tables'
);


select ok(
  not has_table_privilege('anon', 'public.build02_acl_probe_table_20261216', 'SELECT')
  and not has_table_privilege('authenticated', 'public.build02_acl_probe_table_20261216', 'SELECT')
  and not has_table_privilege('anon', 'public.build02_acl_probe_table_20261216', 'TRUNCATE')
  and not has_table_privilege('authenticated', 'public.build02_acl_probe_table_20261216', 'TRUNCATE'),
  'Future public tables created by postgres do not grant API-role privileges'
);

select ok(
  not has_function_privilege('anon', 'public.build02_acl_probe_function_20261216()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.build02_acl_probe_function_20261216()', 'EXECUTE')
  and not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    where n.nspname = 'public'
      and p.proname = 'build02_acl_probe_function_20261216'
      and a.grantee = 0
      and a.privilege_type = 'EXECUTE'
  ),
  'Future public functions are not executable by API roles or PUBLIC by default'
);

select ok(
  not has_sequence_privilege('anon', 'public.build02_acl_probe_sequence_20261216', 'USAGE')
  and not has_sequence_privilege('authenticated', 'public.build02_acl_probe_sequence_20261216', 'USAGE')
  and not has_sequence_privilege('anon', 'public.build02_acl_probe_sequence_20261216', 'SELECT')
  and not has_sequence_privilege('authenticated', 'public.build02_acl_probe_sequence_20261216', 'SELECT')
  and not has_sequence_privilege('anon', 'public.build02_acl_probe_sequence_20261216', 'UPDATE')
  and not has_sequence_privilege('authenticated', 'public.build02_acl_probe_sequence_20261216', 'UPDATE'),
  'Future public sequences do not grant API-role privileges'
);

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{}', true);

select is(
  (select count(id)::bigint from public.stores
   where status = 'active'
     and id in (
       '20000000-0000-0000-0000-000000000001',
       '20000000-0000-0000-0000-000000000002'
     )),
  2::bigint,
  'Anonymous users can still read active stores through safe columns'
);

select is(
  (select count(p.id)::bigint
   from public.products p
   join public.stores s on s.id = p.store_id
   where p.status = 'active' and s.status = 'active'
     and s.id in (
       '20000000-0000-0000-0000-000000000001',
       '20000000-0000-0000-0000-000000000002'
     )),
  2::bigint,
  'Anonymous catalogue queries still join active products to active stores'
);

select is(
  (select count(*)::bigint from public.products
   where id = '50000000-0000-0000-0000-000000000003'),
  0::bigint,
  'Anonymous users cannot discover an active product with zero stock'
);

select is(
  (select count(*)::bigint from public.product_images
   where product_id = '50000000-0000-0000-0000-000000000003'),
  0::bigint,
  'Anonymous users cannot read images for an out-of-stock product'
);

select is(
  (select count(*)::bigint from storage.objects
   where bucket_id = 'product-images'
     and name = '10000000-0000-0000-0000-000000000003/50000000-0000-0000-0000-000000000001/test-image.jpg'),
  1::bigint,
  'Anonymous visitors can read images attached to active public listings'
);

reset role;

select ok(
  not (select public from storage.buckets where id = 'product-images'),
  'Product images are stored in a private bucket'
);

select * from finish();

rollback;
