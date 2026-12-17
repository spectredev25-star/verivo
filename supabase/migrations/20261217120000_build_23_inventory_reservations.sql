-- BUILD 2.3 — Inventory reservation engine
-- The inventory table is authoritative. products.stock_quantity remains a
-- compatibility mirror of inventory.available_quantity for existing catalogue/cart reads.
-- Orders/order_items are created from the Technical PRD because reservations
-- must reference a real order and its immutable product line snapshots.

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default (
    'VER-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
  ),
  customer_id uuid not null references auth.users(id) on delete restrict,
  vendor_id uuid not null references public.stores(id) on delete restrict,
  status text not null default 'PENDING_PAYMENT'
    check (status in (
      'PENDING_PAYMENT','PAID','PROCESSING','READY_FOR_FULFILLMENT',
      'OUT_FOR_DELIVERY','READY_FOR_PICKUP','COMPLETED','PAYMENT_FAILED',
      'CANCELLED','REFUND_PENDING','REFUNDED','DELIVERY_FAILED'
    )),
  payment_status text not null default 'PENDING'
    check (payment_status in ('PENDING','SUCCESS','FAILED','REFUNDED')),
  fulfillment_method text not null
    check (fulfillment_method in ('LOCAL_DELIVERY','CUSTOMER_PICKUP')),
  fulfillment_status text not null default 'PENDING'
    check (fulfillment_status in (
      'PENDING','PROCESSING','READY_FOR_FULFILLMENT','OUT_FOR_DELIVERY',
      'READY_FOR_PICKUP','COMPLETED','DELIVERY_FAILED'
    )),
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  delivery_address_snapshot jsonb,
  vendor_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_delivery_snapshot_object_check
    check (delivery_address_snapshot is null or jsonb_typeof(delivery_address_snapshot) = 'object'),
  constraint orders_vendor_snapshot_object_check
    check (jsonb_typeof(vendor_snapshot) = 'object')
);

create index if not exists orders_customer_created_idx
  on public.orders(customer_id, created_at desc);
create index if not exists orders_vendor_created_idx
  on public.orders(vendor_id, created_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  product_id uuid references public.products(id) on delete set null,
  product_name_snapshot text not null check (char_length(btrim(product_name_snapshot)) between 1 and 150),
  vendor_name_snapshot text not null check (char_length(btrim(vendor_name_snapshot)) between 1 and 150),
  unit_price numeric(12,2) not null check (unit_price > 0),
  quantity integer not null check (quantity between 1 and 1000),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  line_total numeric(12,2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);

create unique index if not exists order_items_order_product_idx
  on public.order_items(order_id, product_id)
  where product_id is not null;
create index if not exists order_items_product_idx
  on public.order_items(product_id);

create table if not exists public.inventory (
  product_id uuid primary key references public.products(id) on delete cascade,
  available_quantity integer not null default 0 check (available_quantity >= 0),
  reserved_quantity integer not null default 0 check (reserved_quantity >= 0),
  sold_quantity integer not null default 0 check (sold_quantity >= 0),
  updated_at timestamptz not null default now()
);

insert into public.inventory(product_id, available_quantity)
select p.id, p.stock_quantity
from public.products p
on conflict (product_id) do nothing;

create table if not exists public.inventory_reservations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity between 1 and 1000),
  expires_at timestamptz not null,
  status text not null default 'ACTIVE'
    check (status in ('ACTIVE','CONVERTED','EXPIRED','RELEASED')),
  created_at timestamptz not null default now(),
  converted_at timestamptz,
  released_at timestamptz,
  release_reason text check (
    release_reason is null or release_reason in ('PAYMENT_FAILED','EXPIRED','CANCELLED')
  ),
  constraint inventory_reservations_terminal_state_check check (
    (status = 'ACTIVE' and converted_at is null and released_at is null and release_reason is null)
    or (status = 'CONVERTED' and converted_at is not null and released_at is null and release_reason is null)
    or (status in ('EXPIRED','RELEASED') and converted_at is null and released_at is not null and release_reason is not null)
  ),
  constraint inventory_reservations_expiry_after_creation_check
    check (expires_at > created_at),
  constraint inventory_reservations_order_product_key unique (order_id, product_id)
);

create index if not exists inventory_reservations_expiry_idx
  on public.inventory_reservations(expires_at, product_id)
  where status = 'ACTIVE';
create index if not exists inventory_reservations_order_status_idx
  on public.inventory_reservations(order_id, status);

create table if not exists public.inventory_reservation_events (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.inventory_reservations(id) on delete restrict,
  order_id uuid not null references public.orders(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  event_type text not null check (
    event_type in ('RESERVED','CONVERTED','RELEASED','EXPIRED')
  ),
  quantity integer not null check (quantity > 0),
  actor_user_id uuid references auth.users(id) on delete set null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint inventory_reservation_events_metadata_object_check
    check (jsonb_typeof(metadata) = 'object')
);

create index if not exists inventory_reservation_events_order_idx
  on public.inventory_reservation_events(order_id, created_at);

create or replace function public.reject_inventory_reservation_event_mutation()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  raise exception 'Inventory reservation events are append-only' using errcode = 'P0001';
end;
$function$;

revoke all on function public.reject_inventory_reservation_event_mutation()
  from public, anon, authenticated, service_role;

drop trigger if exists inventory_reservation_events_append_only
  on public.inventory_reservation_events;
create trigger inventory_reservation_events_append_only
before update or delete on public.inventory_reservation_events
for each row
execute function public.reject_inventory_reservation_event_mutation();

-- Vendor order history remains readable by the owning vendor even if the
-- store is later suspended; public storefront eligibility is a separate concern.
create or replace function public.is_my_vendor_store_owner(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null and exists (
    select 1
    from public.stores s
    join public.user_roles ur on ur.user_id = (select auth.uid())
    where s.id = p_store_id
      and s.owner_id = (select auth.uid())
      and ur.role = 'vendor'::public.app_role
  );
$function$;

revoke all on function public.is_my_vendor_store_owner(uuid) from public, anon;
grant execute on function public.is_my_vendor_store_owner(uuid) to authenticated;

-- All inventory and reservation state is server-controlled. Authenticated users
-- may read only their own order/reservation summaries; they cannot write these tables.
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.inventory enable row level security;
alter table public.inventory_reservations enable row level security;
alter table public.inventory_reservation_events enable row level security;

revoke all privileges on table public.orders, public.order_items, public.inventory,
  public.inventory_reservations, public.inventory_reservation_events
  from public, anon, authenticated;
grant all privileges on table public.orders, public.order_items, public.inventory,
  public.inventory_reservations, public.inventory_reservation_events to service_role;
grant select on public.orders, public.order_items, public.inventory_reservations
  to authenticated;

drop policy if exists "Customers and vendors read permitted orders" on public.orders;
create policy "Customers and vendors read permitted orders"
on public.orders for select to authenticated
using (
  customer_id = (select auth.uid())
  or (select public.is_my_vendor_store_owner(orders.vendor_id))
  or (select public.has_app_role('admin'::public.app_role))
);

drop policy if exists "Customers and vendors read permitted order items" on public.order_items;
create policy "Customers and vendors read permitted order items"
on public.order_items for select to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and (
        o.customer_id = (select auth.uid())
        or (select public.is_my_vendor_store(o.vendor_id))
        or (select public.has_app_role('admin'::public.app_role))
      )
  )
);

drop policy if exists "Customers and vendors read permitted reservations" on public.inventory_reservations;
create policy "Customers and vendors read permitted reservations"
on public.inventory_reservations for select to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = inventory_reservations.order_id
      and (
        o.customer_id = (select auth.uid())
        or (select public.is_my_vendor_store(o.vendor_id))
        or (select public.has_app_role('admin'::public.app_role))
      )
  )
);

-- Product stock is retained as a compatibility mirror for existing public
-- catalogue and cart code. Vendor edits to stock_quantity update available stock;
-- reservation lifecycle changes update the mirror from inventory.
create or replace function public.sync_inventory_from_product_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.inventory(product_id, available_quantity)
  values (new.id, new.stock_quantity)
  on conflict (product_id) do update
    set available_quantity = excluded.available_quantity,
        updated_at = now()
    where public.inventory.available_quantity is distinct from excluded.available_quantity;
  return new;
end;
$function$;

create or replace function public.sync_product_stock_from_inventory()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.available_quantity is distinct from old.available_quantity then
    update public.products
    set stock_quantity = new.available_quantity
    where id = new.product_id
      and stock_quantity is distinct from new.available_quantity;
  end if;
  return new;
end;
$function$;

revoke all on function public.sync_inventory_from_product_stock() from public, anon, authenticated;
revoke all on function public.sync_product_stock_from_inventory() from public, anon, authenticated;

drop trigger if exists products_sync_inventory_stock on public.products;
create trigger products_sync_inventory_stock
after insert or update of stock_quantity on public.products
for each row
execute function public.sync_inventory_from_product_stock();

drop trigger if exists inventory_sync_product_stock on public.inventory;
create trigger inventory_sync_product_stock
after update of available_quantity on public.inventory
for each row
execute function public.sync_product_stock_from_inventory();

-- The reservation creation function is customer-authenticated, order-owner scoped,
-- and SECURITY DEFINER only to perform the protected multi-table transaction.
create or replace function public.reserve_order_inventory(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_order public.orders%rowtype;
  v_item record;
  v_store_status text;
  v_vendor_role boolean;
  v_available integer;
  v_expires_at timestamptz := pg_catalog.clock_timestamp() + interval '15 minutes';
  v_existing_count integer;
  v_item_count integer;
  v_existing_expiry timestamptz;
  v_reservation_id uuid;
  v_reservations jsonb := '[]'::jsonb;
begin
  if v_user_id is null
     or not (select public.has_app_role('customer'::public.app_role)) then
    raise exception 'Customer inventory reservation access required' using errcode = '42501';
  end if;
  if p_order_id is null then
    raise exception 'A valid order is required' using errcode = '22023';
  end if;

  select * into v_order
  from public.orders o
  where o.id = p_order_id
    and o.customer_id = v_user_id
  for update;

  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if v_order.status <> 'PENDING_PAYMENT' or v_order.payment_status <> 'PENDING' then
    raise exception 'Order is not awaiting payment' using errcode = '23514';
  end if;

  select count(*) into v_item_count
  from public.order_items oi
  where oi.order_id = p_order_id;

  if v_item_count = 0 then
    raise exception 'Order has no items' using errcode = '23514';
  end if;

  select count(*) into v_existing_count
  from public.inventory_reservations ir
  where ir.order_id = p_order_id;

  if v_existing_count > 0 then
    if v_existing_count <> v_item_count
       or exists (
         select 1 from public.inventory_reservations ir
         left join public.order_items oi
           on oi.order_id = ir.order_id and oi.product_id = ir.product_id
         where ir.order_id = p_order_id
           and (oi.product_id is null or ir.status <> 'ACTIVE'
                or ir.expires_at <= pg_catalog.clock_timestamp()
                or ir.quantity <> oi.quantity)
       )
       or exists (
         select 1 from public.order_items oi
         left join public.inventory_reservations ir
           on ir.order_id = oi.order_id and ir.product_id = oi.product_id
         where oi.order_id = p_order_id and ir.id is null
       ) then
      raise exception 'Order already has a non-reusable reservation state' using errcode = '23505';
    end if;
    select min(ir.expires_at), coalesce(jsonb_agg(jsonb_build_object(
      'reservationId', ir.id, 'productId', ir.product_id,
      'quantity', ir.quantity, 'expiresAt', ir.expires_at
    ) order by ir.product_id), '[]'::jsonb)
    into v_existing_expiry, v_reservations
    from public.inventory_reservations ir
    where ir.order_id = p_order_id;
    return jsonb_build_object('orderId', p_order_id, 'expiresAt', v_existing_expiry, 'reservations', v_reservations, 'reused', true);
  end if;

  for v_item in
    select oi.product_id, oi.quantity
    from public.order_items oi
    where oi.order_id = p_order_id
    order by oi.product_id
  loop
    if v_item.product_id is null or v_item.quantity < 1 then
      raise exception 'Order contains an invalid product line' using errcode = '23514';
    end if;

    select s.status,
      exists (
        select 1 from public.user_roles ur
        where ur.user_id = s.owner_id and ur.role = 'vendor'::public.app_role
      )
    into v_store_status, v_vendor_role
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = v_item.product_id
      and p.store_id = v_order.vendor_id
      and p.status = 'active'
    for update of p, s;

    if not found or v_store_status <> 'active' or not v_vendor_role then
      raise exception 'An order product or vendor is unavailable' using errcode = '23514';
    end if;

    select i.available_quantity into v_available
    from public.inventory i
    where i.product_id = v_item.product_id
    for update;

    if not found then
      raise exception 'Inventory record is missing for an order product' using errcode = '23514';
    end if;

    update public.inventory
    set available_quantity = available_quantity - v_item.quantity,
        reserved_quantity = reserved_quantity + v_item.quantity,
        updated_at = pg_catalog.clock_timestamp()
    where product_id = v_item.product_id
      and available_quantity >= v_item.quantity;

    if not found then
      raise exception 'Insufficient available inventory' using errcode = 'P0001';
    end if;

    insert into public.inventory_reservations (
      order_id, product_id, quantity, expires_at, status
    ) values (
      p_order_id, v_item.product_id, v_item.quantity, v_expires_at, 'ACTIVE'
    ) returning id into v_reservation_id;

    insert into public.inventory_reservation_events (
      reservation_id, order_id, product_id, event_type, quantity, actor_user_id
    ) values (
      v_reservation_id, p_order_id, v_item.product_id, 'RESERVED', v_item.quantity, v_user_id
    );

    v_reservations := v_reservations || jsonb_build_array(jsonb_build_object(
      'reservationId', v_reservation_id,
      'productId', v_item.product_id,
      'quantity', v_item.quantity,
      'expiresAt', v_expires_at
    ));
  end loop;

  return jsonb_build_object(
    'orderId', p_order_id,
    'expiresAt', v_expires_at,
    'reservations', v_reservations,
    'reused', false
  );
end;
$function$;

revoke all on function public.reserve_order_inventory(uuid) from public, anon, authenticated;
grant execute on function public.reserve_order_inventory(uuid) to authenticated;

-- These state transitions are restricted to trusted backend/database workers.
create or replace function public.convert_order_inventory_reservations(p_order_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_order public.orders%rowtype;
  v_res record;
  v_total integer;
  v_converted integer;
  v_count integer := 0;
begin
  if current_user not in ('service_role','postgres') then
    raise exception 'Trusted payment verification is required' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found' using errcode = 'P0002'; end if;
  if v_order.status <> 'PAID' or v_order.payment_status <> 'SUCCESS' then
    raise exception 'Verified successful payment is required before inventory conversion' using errcode = '23514';
  end if;

  select count(*), count(*) filter (where status = 'CONVERTED')
  into v_total, v_converted
  from public.inventory_reservations
  where order_id = p_order_id;

  if v_total = 0 then raise exception 'No inventory reservations exist for this order' using errcode = '23514'; end if;
  if v_converted = v_total then
    return jsonb_build_object('orderId', p_order_id, 'converted', 0, 'alreadyConverted', true);
  end if;
  if exists (
    select 1 from public.inventory_reservations
    where order_id = p_order_id and status <> 'ACTIVE'
  ) then
    raise exception 'Order reservations are not all active' using errcode = '23514';
  end if;

  for v_res in
    select id, product_id, quantity, expires_at
    from public.inventory_reservations
    where order_id = p_order_id and status = 'ACTIVE'
    order by product_id
    for update
  loop
    if v_res.expires_at <= pg_catalog.clock_timestamp() then
      raise exception 'Inventory reservation has expired; payment requires reconciliation' using errcode = '23514';
    end if;

    perform 1 from public.products where id = v_res.product_id for update;

    update public.inventory
    set reserved_quantity = reserved_quantity - v_res.quantity,
        sold_quantity = sold_quantity + v_res.quantity,
        updated_at = pg_catalog.clock_timestamp()
    where product_id = v_res.product_id
      and reserved_quantity >= v_res.quantity;

    if not found then
      raise exception 'Reserved inventory counters are inconsistent' using errcode = '23514';
    end if;

    update public.inventory_reservations
    set status = 'CONVERTED', converted_at = pg_catalog.clock_timestamp()
    where id = v_res.id and status = 'ACTIVE';

    insert into public.inventory_reservation_events (
      reservation_id, order_id, product_id, event_type, quantity
    ) values (
      v_res.id, p_order_id, v_res.product_id, 'CONVERTED', v_res.quantity
    );
    v_count := v_count + 1;
  end loop;

  return jsonb_build_object('orderId', p_order_id, 'converted', v_count, 'alreadyConverted', false);
end;
$function$;

create or replace function public.release_order_inventory_reservations(
  p_order_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_order public.orders%rowtype;
  v_res record;
  v_count integer := 0;
  v_terminal_count integer;
begin
  if current_user not in ('service_role','postgres') then
    raise exception 'Trusted payment or order processing is required' using errcode = '42501';
  end if;
  if p_reason not in ('PAYMENT_FAILED','EXPIRED','CANCELLED') then
    raise exception 'Invalid inventory release reason' using errcode = '22023';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found' using errcode = 'P0002'; end if;
  if v_order.payment_status = 'SUCCESS' or v_order.status in ('PAID','PROCESSING','READY_FOR_FULFILLMENT','OUT_FOR_DELIVERY','READY_FOR_PICKUP','COMPLETED') then
    raise exception 'Paid order inventory cannot be released' using errcode = '23514';
  end if;

  select count(*) into v_terminal_count
  from public.inventory_reservations
  where order_id = p_order_id and status = 'CONVERTED';
  if v_terminal_count > 0 then
    raise exception 'Converted inventory cannot be released' using errcode = '23514';
  end if;
  if p_reason = 'EXPIRED' and exists (
    select 1 from public.inventory_reservations
    where order_id = p_order_id and status = 'ACTIVE'
      and expires_at > pg_catalog.clock_timestamp()
  ) then
    raise exception 'Reservation has not expired' using errcode = '23514';
  end if;

  for v_res in
    select id, product_id, quantity
    from public.inventory_reservations
    where order_id = p_order_id and status = 'ACTIVE'
    order by product_id
    for update
  loop
    perform 1 from public.products where id = v_res.product_id for update;

    update public.inventory
    set available_quantity = available_quantity + v_res.quantity,
        reserved_quantity = reserved_quantity - v_res.quantity,
        updated_at = pg_catalog.clock_timestamp()
    where product_id = v_res.product_id
      and reserved_quantity >= v_res.quantity;

    if not found then
      raise exception 'Reserved inventory counters are inconsistent' using errcode = '23514';
    end if;

    update public.inventory_reservations
    set status = case when p_reason = 'EXPIRED' then 'EXPIRED' else 'RELEASED' end,
        released_at = pg_catalog.clock_timestamp(),
        release_reason = p_reason
    where id = v_res.id and status = 'ACTIVE';

    insert into public.inventory_reservation_events (
      reservation_id, order_id, product_id, event_type, quantity, reason
    ) values (
      v_res.id, p_order_id, v_res.product_id,
      case when p_reason = 'EXPIRED' then 'EXPIRED' else 'RELEASED' end,
      v_res.quantity, p_reason
    );
    v_count := v_count + 1;
  end loop;

  update public.orders
  set status = case
        when p_reason = 'CANCELLED' then 'CANCELLED'
        else 'PAYMENT_FAILED'
      end,
      payment_status = 'FAILED',
      updated_at = pg_catalog.clock_timestamp()
  where id = p_order_id;

  return jsonb_build_object(
    'orderId', p_order_id,
    'released', v_count,
    'reason', p_reason,
    'alreadyReleased', v_count = 0
  );
end;
$function$;

create or replace function public.expire_inventory_reservations(p_limit integer default 100)
returns integer
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_order_id uuid;
  v_released jsonb;
  v_total integer := 0;
  v_count integer;
begin
  if current_user not in ('service_role','postgres') then
    raise exception 'Trusted inventory expiry worker is required' using errcode = '42501';
  end if;
  if p_limit is null or p_limit < 1 or p_limit > 1000 then
    raise exception 'Expiry batch size must be between 1 and 1000' using errcode = '22023';
  end if;

  for v_order_id in
    select o.id
    from public.orders o
    where o.status = 'PENDING_PAYMENT'
      and o.payment_status = 'PENDING'
      and exists (
        select 1 from public.inventory_reservations ir
        where ir.order_id = o.id
          and ir.status = 'ACTIVE'
          and ir.expires_at <= pg_catalog.clock_timestamp()
      )
    order by o.created_at, o.id
    limit p_limit
    for update of o skip locked
  loop
    v_released := public.release_order_inventory_reservations(v_order_id, 'EXPIRED');
    v_count := coalesce((v_released ->> 'released')::integer, 0);
    v_total := v_total + v_count;
  end loop;

  return v_total;
end;
$function$;

revoke all on function public.convert_order_inventory_reservations(uuid) from public, anon, authenticated;
revoke all on function public.release_order_inventory_reservations(uuid, text) from public, anon, authenticated;
revoke all on function public.expire_inventory_reservations(integer) from public, anon, authenticated;
grant execute on function public.convert_order_inventory_reservations(uuid) to service_role;
grant execute on function public.release_order_inventory_reservations(uuid, text) to service_role;
grant execute on function public.expire_inventory_reservations(integer) to service_role;

comment on table public.inventory is
  'Authoritative per-product inventory counters. available_quantity is mirrored to products.stock_quantity for legacy catalogue reads.';
comment on table public.inventory_reservations is
  'Per-order product stock reservations. ACTIVE reservations expire 15 minutes after creation.';
comment on table public.inventory_reservation_events is
  'Append-only lifecycle event ledger for reservation reconciliation.';
comment on function public.reserve_order_inventory(uuid) is
  'Atomically reserves every order item for 15 minutes. Only the owning customer can invoke it.';
comment on function public.convert_order_inventory_reservations(uuid) is
  'Converts active reservations to sold inventory only after a trusted payment flow marks the order PAID/SUCCESS.';
comment on function public.expire_inventory_reservations(integer) is
  'Releases expired pending-payment order reservations in bounded batches.';

-- Expiry is processed every minute by Supabase Cron. The worker is database-local,
-- does not require an exposed HTTP endpoint or a service-role secret in the app.
create extension if not exists pg_cron with schema pg_catalog;
do $schedule$
declare
  v_job_id bigint;
begin
  select jobid into v_job_id
  from cron.job
  where jobname = 'verivo-expire-inventory-reservations';
  if v_job_id is not null then
    perform cron.unschedule(v_job_id);
  end if;
  perform cron.schedule(
    'verivo-expire-inventory-reservations',
    '* * * * *',
    'select public.expire_inventory_reservations(100);'
  );
end;
$schedule$;
