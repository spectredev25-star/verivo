-- BUILD 2.1 customer cart authorization and inventory regression tests.
-- Run with: supabase test db
-- Fixtures are rolled back and do not persist.

begin;

create schema if not exists extensions;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(20);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
(
  '71000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'build21-cart-customer-a@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
),
(
  '71000000-0000-4000-8000-000000000002',
  'authenticated', 'authenticated', 'build21-cart-customer-b@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
),
(
  '71000000-0000-4000-8000-000000000003',
  'authenticated', 'authenticated', 'build21-cart-vendor@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
),
(
  '71000000-0000-4000-8000-000000000004',
  'authenticated', 'authenticated', 'build21-cart-vendor-two@test.invalid', '',
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
);

update public.user_roles
set role = 'vendor'::public.app_role
where user_id in ('71000000-0000-4000-8000-000000000003','71000000-0000-4000-8000-000000000004');

insert into public.stores (id, owner_id, name, slug, status)
values
('72000000-0000-4000-8000-000000000001',
 '71000000-0000-4000-8000-000000000003',
 'Build 2.1 Active Vendor', 'build-21-active-vendor', 'active'),
('72000000-0000-4000-8000-000000000002',
 '71000000-0000-4000-8000-000000000004',
 'Build 2.1 Suspended Vendor', 'build-21-suspended-vendor', 'suspended');

insert into public.products (id, store_id, name, slug, price, currency, stock_quantity, status)
values
('73000000-0000-4000-8000-000000000001',
 '72000000-0000-4000-8000-000000000001',
 'Build 2.1 Available Product', 'build-21-available-product', 2500, 'NGN', 4, 'active'),
('73000000-0000-4000-8000-000000000002',
 '72000000-0000-4000-8000-000000000001',
 'Build 2.1 Archived Product', 'build-21-archived-product', 3000, 'NGN', 4, 'archived'),
('73000000-0000-4000-8000-000000000003',
 '72000000-0000-4000-8000-000000000002',
 'Build 2.1 Suspended Store Product', 'build-21-suspended-product', 3500, 'NGN', 4, 'active');

select ok(
  has_function_privilege('authenticated', 'public.add_customer_cart_item(uuid,integer)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.add_customer_cart_item(uuid,integer)', 'EXECUTE')
  and not has_function_privilege('public', 'public.add_customer_cart_item(uuid,integer)', 'EXECUTE'),
  'Cart mutation RPC is executable only by authenticated API users'
);

select ok(
  has_table_privilege('authenticated', 'public.customer_carts', 'SELECT')
  and has_table_privilege('authenticated', 'public.customer_cart_items', 'SELECT')
  and not has_table_privilege('authenticated', 'public.customer_carts', 'INSERT')
  and not has_table_privilege('authenticated', 'public.customer_cart_items', 'UPDATE')
  and not has_table_privilege('anon', 'public.customer_carts', 'SELECT'),
  'API roles can read only authenticated cart rows and cannot write tables directly'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '71000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"71000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select lives_ok(
  $$select set_config(
    'test.cart_item_id',
    public.add_customer_cart_item('73000000-0000-4000-8000-000000000001', 2)::text,
    true
  )$$,
  'Customer A can add an eligible product and retain its item ID for ownership tests'
);

select is(
  (select count(*)::integer from public.customer_carts
   where customer_id = '71000000-0000-4000-8000-000000000001'),
  1,
  'Adding an item creates one persistent cart for the customer'
);

select is(
  (select quantity from public.customer_cart_items i
   join public.customer_carts c on c.id = i.cart_id
   where c.customer_id = '71000000-0000-4000-8000-000000000001'),
  2,
  'Cart stores the requested quantity only'
);

select lives_ok(
  $$select public.add_customer_cart_item('73000000-0000-4000-8000-000000000001', 1)$$,
  'Adding an existing product increments its quantity'
);

select is(
  (select count(*)::integer from public.customer_cart_items i
   join public.customer_carts c on c.id = i.cart_id
   where c.customer_id = '71000000-0000-4000-8000-000000000001'),
  1,
  'Unique cart/product constraint prevents duplicate rows'
);

select is(
  (select quantity from public.customer_cart_items i
   join public.customer_carts c on c.id = i.cart_id
   where c.customer_id = '71000000-0000-4000-8000-000000000001'),
  3,
  'Duplicate add increases the single row quantity'
);

select throws_ok(
  $$select public.add_customer_cart_item('73000000-0000-4000-8000-000000000001', 2)$$,
  'P0001', 'Requested quantity exceeds available stock',
  'Adding beyond current inventory is rejected'
);

select throws_ok(
  $$select public.add_customer_cart_item('73000000-0000-4000-8000-000000000002', 1)$$,
  'P0001', 'Product is unavailable',
  'Archived products cannot be added'
);

select throws_ok(
  $$select public.add_customer_cart_item('73000000-0000-4000-8000-000000000003', 1)$$,
  'P0001', 'Product is unavailable',
  'Products from suspended stores cannot be added'
);

select lives_ok(
  $$select public.set_customer_cart_item_quantity(
    (select i.id from public.customer_cart_items i
     join public.customer_carts c on c.id = i.cart_id
     where c.customer_id = '71000000-0000-4000-8000-000000000001'),
    4
  )$$,
  'Customer can set an owned item quantity within current stock'
);

select throws_ok(
  $$select public.set_customer_cart_item_quantity(
    (select i.id from public.customer_cart_items i
     join public.customer_carts c on c.id = i.cart_id
     where c.customer_id = '71000000-0000-4000-8000-000000000001'),
    5
  )$$,
  'P0001', 'Requested quantity exceeds available stock',
  'Quantity updates cannot exceed current inventory'
);

select set_config('request.jwt.claim.sub', '71000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"71000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

select is(
  (select count(*)::integer from public.customer_carts),
  0,
  'Customer B cannot read Customer A cart'
);

select throws_ok(
  $$select public.set_customer_cart_item_quantity(
    current_setting('test.cart_item_id')::uuid,
    1
  )$$,
  'P0001', 'Cart item not found',
  'Customer B cannot update Customer A cart item'
);

select is(
  public.remove_customer_cart_item(current_setting('test.cart_item_id')::uuid),
  false,
  'Customer B cannot remove Customer A cart item'
);

select set_config('request.jwt.claim.sub', '71000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"71000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

select throws_ok(
  $$select public.add_customer_cart_item('73000000-0000-4000-8000-000000000001', 1)$$,
  'P0001', 'Customer cart access required',
  'Vendors cannot mutate customer carts'
);

select is(
  (select count(*)::integer from public.customer_carts),
  0,
  'Vendor cannot read a customer cart'
);

select throws_ok(
  $$insert into public.customer_carts (customer_id)
    values ('71000000-0000-4000-8000-000000000003')$$,
  '42501', 'permission denied for table customer_carts',
  'Authenticated users cannot bypass cart creation RPC'
);

select throws_ok(
  $$update public.customer_cart_items
    set quantity = 1
    where id = current_setting('test.cart_item_id')::uuid$$,
  '42501', 'permission denied for table customer_cart_items',
  'Authenticated users cannot bypass quantity validation with direct table updates'
);

reset role;
rollback;
