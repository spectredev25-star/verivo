-- BUILD 2.2: customer-owned delivery address management.
-- Extend the observed live addresses table; do not create a parallel address model.
-- No order table exists yet, so historical order snapshots are specified in the
-- build document and will be implemented with the future order schema.

alter table public.addresses
  add column if not exists address_line2 text;

alter table public.addresses
  add constraint addresses_label_length_check
    check (char_length(btrim(label)) between 1 and 40),
  add constraint addresses_recipient_name_length_check
    check (char_length(btrim(recipient_name)) between 2 and 120),
  add constraint addresses_phone_format_check
    check (phone ~ '^[+]?[0-9][0-9 ()-]{5,22}[0-9]$'),
  add constraint addresses_address_line_length_check
    check (char_length(btrim(address_line)) between 3 and 200),
  add constraint addresses_address_line2_length_check
    check (address_line2 is null or char_length(btrim(address_line2)) between 1 and 200),
  add constraint addresses_city_length_check
    check (char_length(btrim(city)) between 2 and 100),
  add constraint addresses_state_length_check
    check (char_length(btrim(state)) between 2 and 100),
  add constraint addresses_country_length_check
    check (char_length(btrim(country)) between 2 and 100),
  add constraint addresses_coordinate_pair_check
    check (
      (latitude is null and longitude is null)
      or (
        latitude is not null
        and longitude is not null
        and latitude between -90 and 90
        and longitude between -180 and 180
      )
    );

create unique index if not exists addresses_one_default_per_customer_idx
  on public.addresses(user_id)
  where is_default;

create index if not exists addresses_customer_updated_idx
  on public.addresses(user_id, updated_at desc);

-- The address table was present in the live database before version-controlled
-- migrations. Replace its broad legacy policies with explicit customer ownership.
alter table public.addresses enable row level security;

revoke all privileges on table public.addresses from public, anon, authenticated;
grant select, insert, update, delete on table public.addresses to authenticated;

drop policy if exists "Users can create their own addresses" on public.addresses;
drop policy if exists "Users can delete their own addresses" on public.addresses;
drop policy if exists "Users can view their own addresses" on public.addresses;
drop policy if exists "Customers read their own addresses" on public.addresses;
drop policy if exists "Customers create their own addresses" on public.addresses;
drop policy if exists "Customers update their own addresses" on public.addresses;
drop policy if exists "Customers delete their own addresses" on public.addresses;

create policy "Customers read their own addresses"
on public.addresses
for select
to authenticated
using (
  user_id = (select auth.uid())
  and (select public.has_app_role('customer'::public.app_role))
);

create policy "Customers create their own addresses"
on public.addresses
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and (select public.has_app_role('customer'::public.app_role))
);

create policy "Customers update their own addresses"
on public.addresses
for update
to authenticated
using (
  user_id = (select auth.uid())
  and (select public.has_app_role('customer'::public.app_role))
)
with check (
  user_id = (select auth.uid())
  and (select public.has_app_role('customer'::public.app_role))
);

create policy "Customers delete their own addresses"
on public.addresses
for delete
to authenticated
using (
  user_id = (select auth.uid())
  and (select public.has_app_role('customer'::public.app_role))
);

-- This trigger only maintains metadata; it does not grant API execution.
create or replace function public.touch_customer_address_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

revoke all on function public.touch_customer_address_updated_at()
  from public, anon, authenticated;

drop trigger if exists touch_customer_address_updated_at on public.addresses;
create trigger touch_customer_address_updated_at
before update on public.addresses
for each row
execute function public.touch_customer_address_updated_at();

-- SECURITY INVOKER: RLS and authenticated table grants remain in force.
-- The advisory transaction lock serializes default changes per customer.
create or replace function public.set_customer_default_address(
  p_address_id uuid
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_address_id uuid;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null
     or not (select public.has_app_role('customer'::public.app_role)) then
    raise exception 'Customer address access required';
  end if;

  if p_address_id is null then
    raise exception 'A valid address is required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );

  if not exists (
    select 1
    from public.addresses a
    where a.id = p_address_id
      and a.user_id = v_user_id
  ) then
    raise exception 'Address not found';
  end if;

  update public.addresses
  set is_default = false
  where user_id = v_user_id
    and is_default;

  update public.addresses
  set is_default = true
  where id = p_address_id
    and user_id = v_user_id
  returning id into v_address_id;

  if v_address_id is null then
    raise exception 'Address not found';
  end if;

  return v_address_id;
end;
$function$;

revoke all on function public.set_customer_default_address(uuid)
  from public, anon, authenticated;
grant execute on function public.set_customer_default_address(uuid)
  to authenticated;

comment on column public.addresses.address_line2 is
  'Optional apartment, suite, floor, landmark or additional delivery detail.';
comment on table public.addresses is
  'Private customer delivery addresses. Access is restricted by RLS to the owning customer.';
