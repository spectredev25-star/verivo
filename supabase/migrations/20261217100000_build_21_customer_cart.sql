-- BUILD 2.1: customer-owned persistent carts.
-- Prices, vendor identity and inventory are deliberately not copied into cart rows.
-- They are always read from the current catalogue and revalidated by the database.

create table if not exists public.customer_carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customer_cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.customer_carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customer_cart_items_cart_product_key unique (cart_id, product_id)
);

create index if not exists customer_cart_items_product_id_idx
  on public.customer_cart_items(product_id);

alter table public.customer_carts enable row level security;
alter table public.customer_cart_items enable row level security;

revoke all on table public.customer_carts, public.customer_cart_items
  from public, anon, authenticated;
grant select on table public.customer_carts, public.customer_cart_items
  to authenticated;

drop policy if exists "Customers read their own cart" on public.customer_carts;
create policy "Customers read their own cart"
on public.customer_carts
for select to authenticated
using (
  customer_id = (select auth.uid())
  and public.has_app_role('customer'::public.app_role)
);

drop policy if exists "Customers read their own cart items" on public.customer_cart_items;
create policy "Customers read their own cart items"
on public.customer_cart_items
for select to authenticated
using (
  exists (
    select 1
    from public.customer_carts c
    where c.id = customer_cart_items.cart_id
      and c.customer_id = (select auth.uid())
      and public.has_app_role('customer'::public.app_role)
  )
);

create or replace function public.add_customer_cart_item(
  p_product_id uuid,
  p_quantity integer default 1
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_cart_id uuid;
  v_item_id uuid;
  v_stock integer;
  v_product_status text;
  v_store_status text;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null or not exists (
    select 1 from public.user_roles ur
    where ur.user_id = v_user_id
      and ur.role = 'customer'::public.app_role
  ) then
    raise exception 'Customer cart access required';
  end if;

  if p_product_id is null or p_quantity is null
     or p_quantity < 1 or p_quantity > 1000 then
    raise exception 'Invalid cart quantity';
  end if;

  -- Lock the listing and store while validating so concurrent stock/status
  -- changes cannot race this cart mutation.
  select p.stock_quantity, p.status, s.status
    into v_stock, v_product_status, v_store_status
  from public.products p
  join public.stores s on s.id = p.store_id
  join public.user_roles vendor_role
    on vendor_role.user_id = s.owner_id
   and vendor_role.role = 'vendor'::public.app_role
  where p.id = p_product_id
  for update of p, s;

  if not found or v_product_status <> 'active'
     or v_store_status <> 'active' or v_stock < 1 then
    raise exception 'Product is unavailable';
  end if;

  if p_quantity > v_stock then
    raise exception 'Requested quantity exceeds available stock';
  end if;

  insert into public.customer_carts (customer_id)
  values (v_user_id)
  on conflict (customer_id) do update
    set updated_at = now()
  returning id into v_cart_id;

  insert into public.customer_cart_items as existing (
    cart_id, product_id, quantity
  )
  values (v_cart_id, p_product_id, p_quantity)
  on conflict (cart_id, product_id) do update
    set quantity = existing.quantity + excluded.quantity,
        updated_at = now()
    where existing.quantity + excluded.quantity <= v_stock
  returning id into v_item_id;

  if v_item_id is null then
    raise exception 'Requested quantity exceeds available stock';
  end if;

  update public.customer_carts
  set updated_at = now()
  where id = v_cart_id;

  return v_item_id;
end;
$function$;

create or replace function public.set_customer_cart_item_quantity(
  p_cart_item_id uuid,
  p_quantity integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_cart_id uuid;
  v_product_id uuid;
  v_stock integer;
  v_product_status text;
  v_store_status text;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null or not exists (
    select 1 from public.user_roles ur
    where ur.user_id = v_user_id
      and ur.role = 'customer'::public.app_role
  ) then
    raise exception 'Customer cart access required';
  end if;

  if p_cart_item_id is null or p_quantity is null
     or p_quantity < 1 or p_quantity > 1000 then
    raise exception 'Invalid cart quantity';
  end if;

  -- Read the product reference without taking a cart lock. All mutation
  -- functions acquire locks in product -> cart -> item order to avoid deadlocks.
  select i.product_id
    into v_product_id
  from public.customer_cart_items i
  join public.customer_carts c on c.id = i.cart_id
  where i.id = p_cart_item_id
    and c.customer_id = v_user_id;

  if not found then
    raise exception 'Cart item not found';
  end if;

  select p.stock_quantity, p.status, s.status
    into v_stock, v_product_status, v_store_status
  from public.products p
  join public.stores s on s.id = p.store_id
  join public.user_roles vendor_role
    on vendor_role.user_id = s.owner_id
   and vendor_role.role = 'vendor'::public.app_role
  where p.id = v_product_id
  for update of p, s;

  if not found or v_product_status <> 'active'
     or v_store_status <> 'active' or v_stock < 1 then
    raise exception 'Product is unavailable';
  end if;

  if p_quantity > v_stock then
    raise exception 'Requested quantity exceeds available stock';
  end if;

  select c.id
    into v_cart_id
  from public.customer_cart_items i
  join public.customer_carts c on c.id = i.cart_id
  where i.id = p_cart_item_id
    and i.product_id = v_product_id
    and c.customer_id = v_user_id
  for update of i, c;

  if not found then
    raise exception 'Cart item not found';
  end if;

  update public.customer_cart_items
  set quantity = p_quantity, updated_at = now()
  where id = p_cart_item_id and cart_id = v_cart_id;

  update public.customer_carts
  set updated_at = now()
  where id = v_cart_id;

  return p_cart_item_id;
end;
$function$;

create or replace function public.remove_customer_cart_item(
  p_cart_item_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_cart_id uuid;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null or not exists (
    select 1 from public.user_roles ur
    where ur.user_id = v_user_id
      and ur.role = 'customer'::public.app_role
  ) then
    raise exception 'Customer cart access required';
  end if;

  delete from public.customer_cart_items i
  using public.customer_carts c
  where i.cart_id = c.id
    and i.id = p_cart_item_id
    and c.customer_id = v_user_id
  returning c.id into v_cart_id;

  if v_cart_id is null then
    return false;
  end if;

  update public.customer_carts
  set updated_at = now()
  where id = v_cart_id;

  return true;
end;
$function$;

-- These public-schema SECURITY DEFINER functions are explicit authenticated
-- endpoints: auth.uid() and the authoritative customer role are checked inside.
revoke all on function public.add_customer_cart_item(uuid, integer)
  from public, anon, authenticated;
revoke all on function public.set_customer_cart_item_quantity(uuid, integer)
  from public, anon, authenticated;
revoke all on function public.remove_customer_cart_item(uuid)
  from public, anon, authenticated;

grant execute on function public.add_customer_cart_item(uuid, integer)
  to authenticated;
grant execute on function public.set_customer_cart_item_quantity(uuid, integer)
  to authenticated;
grant execute on function public.remove_customer_cart_item(uuid)
  to authenticated;

comment on table public.customer_carts is
  'One persistent cart per authenticated customer. No client-supplied pricing or vendor data is stored.';
comment on table public.customer_cart_items is
  'Cart quantities reference current catalogue products; price, stock and vendor are always resolved live.';
