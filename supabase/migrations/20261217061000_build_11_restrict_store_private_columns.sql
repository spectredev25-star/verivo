-- BUILD 1.1: prevent public and customer access to private store columns.
-- Public storefront queries retain only the fields required to identify an
-- active store. Admin-only contact details are returned through a guarded RPC.

revoke select on table public.stores from public, anon, authenticated;
grant select (id, name, slug, description, logo_url, status)
on table public.stores to anon, authenticated;

create or replace function public.get_admin_vendor_store_details(
  p_store_ids uuid[]
)
returns table (
  id uuid,
  name text,
  slug text,
  phone text,
  address text
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null or not exists (
    select 1
    from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'admin'::public.app_role
  ) then
    raise exception 'Not authorized to read vendor contact details';
  end if;

  return query
  select s.id, s.name, s.slug, s.phone, s.address
  from public.stores s
  where s.id = any(coalesce(p_store_ids, array[]::uuid[]));
end;
$function$;

revoke all on function public.get_admin_vendor_store_details(uuid[])
from public, anon, authenticated;
grant execute on function public.get_admin_vendor_store_details(uuid[])
to authenticated;
