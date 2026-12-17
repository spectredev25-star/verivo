begin;
create schema if not exists extensions;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(44);

create function public.test_inventory_counters(p_product_id uuid)
returns table(available_quantity integer, reserved_quantity integer, sold_quantity integer, product_stock integer)
language sql
security definer
set search_path = ''
as $function$
  select i.available_quantity, i.reserved_quantity, i.sold_quantity, p.stock_quantity
  from public.inventory i
  join public.products p on p.id = i.product_id
  where i.product_id = p_product_id;
$function$;
grant execute on function public.test_inventory_counters(uuid) to authenticated;

create function public.test_inventory_event_count(p_order_id uuid, p_event_type text)
returns integer
language sql
security definer
set search_path = ''
as $function$
  select count(*)::integer
  from public.inventory_reservation_events
  where order_id = p_order_id and event_type = p_event_type;
$function$;
grant execute on function public.test_inventory_event_count(uuid, text) to authenticated;

create function public.test_inventory_event_mutation_blocked(p_delete boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_delete then
    delete from public.inventory_reservation_events
    where order_id = '86000000-0000-4000-8000-000000000001';
  else
    update public.inventory_reservation_events
    set reason = 'tampered'
    where order_id = '86000000-0000-4000-8000-000000000001';
  end if;
  return false;
exception
  when sqlstate 'P0001' then
    return true;
end;
$function$;
grant execute on function public.test_inventory_event_mutation_blocked(boolean) to public;

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
('83000000-0000-4000-8000-000000000001','authenticated','authenticated','build23-customer-a@test.invalid','',now(),'{"provider":"email","providers":["email"]}','{}',now(),now()),
('83000000-0000-4000-8000-000000000002','authenticated','authenticated','build23-customer-b@test.invalid','',now(),'{"provider":"email","providers":["email"]}','{}',now(),now()),
('83000000-0000-4000-8000-000000000003','authenticated','authenticated','build23-vendor@test.invalid','',now(),'{"provider":"email","providers":["email"]}','{}',now(),now());

update public.user_roles set role='vendor'::public.app_role
where user_id='83000000-0000-4000-8000-000000000003';

insert into public.stores(id,owner_id,name,slug,status)
values('84000000-0000-4000-8000-000000000001','83000000-0000-4000-8000-000000000003','Build 2.3 Inventory Vendor','build-23-inventory-vendor','active');

insert into public.products(id,store_id,name,slug,price,currency,stock_quantity,status)
values
('85000000-0000-4000-8000-000000000001','84000000-0000-4000-8000-000000000001','Final Unit','build-23-final-unit',1000,'NGN',1,'active'),
('85000000-0000-4000-8000-000000000002','84000000-0000-4000-8000-000000000001','Multi Unit','build-23-multi-unit',500,'NGN',5,'active'),
('85000000-0000-4000-8000-000000000003','84000000-0000-4000-8000-000000000001','Out Of Stock','build-23-out-of-stock',250,'NGN',0,'active');

insert into public.orders(id,customer_id,vendor_id,fulfillment_method)
values
('86000000-0000-4000-8000-000000000001','83000000-0000-4000-8000-000000000001','84000000-0000-4000-8000-000000000001','CUSTOMER_PICKUP'),
('86000000-0000-4000-8000-000000000002','83000000-0000-4000-8000-000000000002','84000000-0000-4000-8000-000000000001','CUSTOMER_PICKUP'),
('86000000-0000-4000-8000-000000000003','83000000-0000-4000-8000-000000000001','84000000-0000-4000-8000-000000000001','LOCAL_DELIVERY'),
('86000000-0000-4000-8000-000000000004','83000000-0000-4000-8000-000000000001','84000000-0000-4000-8000-000000000001','CUSTOMER_PICKUP'),
('86000000-0000-4000-8000-000000000005','83000000-0000-4000-8000-000000000001','84000000-0000-4000-8000-000000000001','CUSTOMER_PICKUP');

insert into public.order_items(order_id,product_id,product_name_snapshot,vendor_name_snapshot,unit_price,quantity,line_total)
values
('86000000-0000-4000-8000-000000000001','85000000-0000-4000-8000-000000000001','Final Unit','Inventory Vendor',1000,1,1000),
('86000000-0000-4000-8000-000000000001','85000000-0000-4000-8000-000000000002','Multi Unit','Inventory Vendor',500,2,1000),
('86000000-0000-4000-8000-000000000002','85000000-0000-4000-8000-000000000001','Final Unit','Inventory Vendor',1000,1,1000),
('86000000-0000-4000-8000-000000000003','85000000-0000-4000-8000-000000000002','Multi Unit','Inventory Vendor',500,2,1000),
('86000000-0000-4000-8000-000000000004','85000000-0000-4000-8000-000000000002','Multi Unit','Inventory Vendor',500,1,500),
('86000000-0000-4000-8000-000000000005','85000000-0000-4000-8000-000000000002','Multi Unit','Inventory Vendor',500,2,1000),
('86000000-0000-4000-8000-000000000005','85000000-0000-4000-8000-000000000003','Out Of Stock','Inventory Vendor',250,1,250);

select ok((select relrowsecurity from pg_class where oid='public.inventory'::regclass),'RLS is enabled on authoritative inventory');
select ok((select relrowsecurity from pg_class where oid='public.inventory_reservations'::regclass),'RLS is enabled on inventory reservations');
select ok(has_table_privilege('authenticated','public.orders','SELECT') and not has_table_privilege('authenticated','public.orders','INSERT'),'Customers can read permitted orders but cannot create or alter orders directly');
select ok(not has_table_privilege('authenticated','public.inventory','SELECT') and not has_table_privilege('authenticated','public.inventory','UPDATE'),'Inventory counters are not directly accessible to API users');
select ok(has_table_privilege('authenticated','public.inventory_reservations','SELECT') and not has_table_privilege('authenticated','public.inventory_reservations','INSERT') and not has_table_privilege('authenticated','public.inventory_reservations','UPDATE'),'Reservation rows are read-only to authenticated users');
select ok(has_function_privilege('authenticated','public.reserve_order_inventory(uuid)','EXECUTE') and not has_function_privilege('anon','public.reserve_order_inventory(uuid)','EXECUTE'),'Only authenticated customers can invoke reservation creation');
select ok(not has_function_privilege('authenticated','public.convert_order_inventory_reservations(uuid)','EXECUTE') and not has_function_privilege('authenticated','public.release_order_inventory_reservations(uuid,text)','EXECUTE') and not has_function_privilege('authenticated','public.expire_inventory_reservations(integer)','EXECUTE'),'Payment conversion and release are restricted to trusted workers');

select is((select available_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000001')),1,'Inventory is initialized from existing product stock');
select is((select product_stock from public.test_inventory_counters('85000000-0000-4000-8000-000000000002')),5,'Product stock mirror is retained for catalogue/cart compatibility');

set local role authenticated;
select set_config('request.jwt.claim.sub','83000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"83000000-0000-4000-8000-000000000001","role":"authenticated"}',true);

select lives_ok($$select public.reserve_order_inventory('86000000-0000-4000-8000-000000000001')$$,'Customer A atomically reserves multiple products for one order');
select is((select count(*)::integer from public.inventory_reservations where order_id='86000000-0000-4000-8000-000000000001' and status='ACTIVE'),2,'One active reservation is created per order product');
select is((select available_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000001')),0,'Reserving the final unit makes available inventory zero');
select is((select reserved_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000001')),1,'Reserved counter increases for the final unit');
select is((select product_stock from public.test_inventory_counters('85000000-0000-4000-8000-000000000001')),0,'Legacy product stock mirrors authoritative available inventory');
select ok((select expires_at > created_at and expires_at <= created_at + interval '15 minutes 1 second' from public.inventory_reservations where order_id='86000000-0000-4000-8000-000000000001' limit 1),'Reservation expiry is set to the PRD 15-minute window');
select is((select public.test_inventory_event_count('86000000-0000-4000-8000-000000000001','RESERVED')),2,'Each reservation has a reconciliation event');

select lives_ok($$select public.reserve_order_inventory('86000000-0000-4000-8000-000000000001')$$,'Retrying an active reservation is idempotent');
select is((select count(*)::integer from public.inventory_reservations where order_id='86000000-0000-4000-8000-000000000001'),2,'Idempotent retry does not create duplicate reservations');

select set_config('request.jwt.claim.sub','83000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"83000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select throws_ok($$select public.reserve_order_inventory('86000000-0000-4000-8000-000000000002')$$,'P0001','Insufficient available inventory','Customer B cannot reserve the already reserved final unit');
select is((select count(*)::integer from public.inventory_reservations where order_id='86000000-0000-4000-8000-000000000002'),0,'Rejected oversell creates no reservation');
select throws_ok($$select public.reserve_order_inventory('86000000-0000-4000-8000-000000000001')$$,'P0002','Order not found','Customer B cannot reserve Customer A order');

select set_config('request.jwt.claim.sub','83000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"83000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select throws_ok($$select public.reserve_order_inventory('86000000-0000-4000-8000-000000000005')$$,'P0001','Insufficient available inventory','A multi-item order fails when any requested product is unavailable');
select is((select available_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000002')),3,'Failed multi-item reservation rolls back earlier product deductions');
select is((select count(*)::integer from public.inventory_reservations where order_id='86000000-0000-4000-8000-000000000005'),0,'Failed multi-item reservation leaves no partial reservation rows');

reset role;
update public.orders set status='PAID',payment_status='SUCCESS' where id='86000000-0000-4000-8000-000000000001';
set local role service_role;
select lives_ok($$select public.convert_order_inventory_reservations('86000000-0000-4000-8000-000000000001')$$,'Trusted verified-payment operation converts all reservations to sold');
select lives_ok($$select public.convert_order_inventory_reservations('86000000-0000-4000-8000-000000000001')$$,'Duplicate conversion is idempotent');
select is((select sold_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000001')),1,'Successful purchase increments sold quantity exactly once');
select is((select reserved_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000001')),0,'Conversion releases reserved counter');
select is((select count(*)::integer from public.inventory_reservations where order_id='86000000-0000-4000-8000-000000000001' and status='CONVERTED'),2,'Every reservation reaches CONVERTED state');

select lives_ok($$select public.reserve_order_inventory('86000000-0000-4000-8000-000000000003')$$,'A different order can reserve remaining available stock');
select lives_ok($$select public.release_order_inventory_reservations('86000000-0000-4000-8000-000000000003','PAYMENT_FAILED')$$,'Trusted payment failure releases active reservations');
select is((select available_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000002')),3,'Payment failure restores available quantity');
select is((select reserved_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000002')),0,'Payment failure clears reserved quantity');
select is((select status from public.inventory_reservations where order_id='86000000-0000-4000-8000-000000000003' limit 1),'RELEASED','Payment failure records RELEASED state');
select lives_ok($$select public.release_order_inventory_reservations('86000000-0000-4000-8000-000000000003','PAYMENT_FAILED')$$,'Duplicate release is idempotent and does not restore stock twice');

select lives_ok($$select public.reserve_order_inventory('86000000-0000-4000-8000-000000000004')$$,'Another order can reserve inventory after release');
reset role;
update public.inventory_reservations set expires_at=created_at+interval '1 millisecond' where order_id='86000000-0000-4000-8000-000000000004';
select pg_sleep(0.01);
set local role service_role;
select is(public.expire_inventory_reservations(100),1,'Expiry worker releases an expired reservation');
select is((select status from public.inventory_reservations where order_id='86000000-0000-4000-8000-000000000004' limit 1),'EXPIRED','Expiry worker records EXPIRED state');
select is((select available_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000002')),3,'Expiry restores available stock');
reset role;
select set_config('request.jwt.claim.sub','83000000-0000-4000-8000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"83000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
update public.products set stock_quantity=7 where id='85000000-0000-4000-8000-000000000002';
select is((select available_quantity from public.test_inventory_counters('85000000-0000-4000-8000-000000000002')),7,'Vendor stock edits synchronize to authoritative available inventory');
select ok((select (public.test_inventory_event_count('86000000-0000-4000-8000-000000000001','RESERVED') + public.test_inventory_event_count('86000000-0000-4000-8000-000000000001','CONVERTED') + public.test_inventory_event_count('86000000-0000-4000-8000-000000000003','RESERVED') + public.test_inventory_event_count('86000000-0000-4000-8000-000000000003','RELEASED') + public.test_inventory_event_count('86000000-0000-4000-8000-000000000004','RESERVED') + public.test_inventory_event_count('86000000-0000-4000-8000-000000000004','EXPIRED'))) = 8,'Reservation lifecycle events support reconciliation');
select is(public.test_inventory_event_mutation_blocked(false),true,'Trusted service role cannot rewrite reservation event history');
select is(public.test_inventory_event_mutation_blocked(true),true,'Trusted service role cannot delete reservation event history');

reset role;
select set_config('request.jwt.claim.sub','83000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"83000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select is((select count(*)::integer from public.inventory_reservations),0,'Customer B cannot read Customer A reservations');

reset role;
select * from finish();
rollback;
