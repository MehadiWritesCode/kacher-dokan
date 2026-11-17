alter table public.orders add column if not exists customer_name text;

update public.orders o
set customer_name = nullif(trim(p.full_name), '')
from public.profiles p
where p.id = o.customer_id and o.customer_name is null;

create or replace function public.set_order_customer_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select nullif(trim(full_name), '')
  into new.customer_name
  from public.profiles
  where id = new.customer_id;
  return new;
end;
$$;

drop trigger if exists orders_set_customer_name on public.orders;
create trigger orders_set_customer_name
  before insert on public.orders
  for each row execute function public.set_order_customer_name();

create index if not exists orders_shop_status_idx
  on public.orders (shop_id, status, created_at desc);

-- Only valid status transitions, only by the shop owner
create or replace function public.set_order_status(
  p_id uuid,
  p_status public.order_status
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current public.order_status;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select o.status into v_current
  from public.orders o
  join public.shops s on s.id = o.shop_id
  where o.id = p_id and s.owner_id = auth.uid()
  for update of o;

  if not found then
    raise exception 'order not found';
  end if;

  if not (
    (v_current = 'pending' and p_status in ('accepted', 'rejected'))
    or (v_current = 'accepted' and p_status in ('out_for_delivery', 'cancelled'))
    or (v_current = 'out_for_delivery' and p_status = 'delivered')
  ) then
    raise exception 'invalid transition';
  end if;

  update public.orders set status = p_status where id = p_id;
end;
$$;

revoke all on function public.set_order_status(uuid, public.order_status) from public, anon;
grant execute on function public.set_order_status(uuid, public.order_status) to authenticated;

-- No direct status writes from the client any more
drop policy if exists "orders_update_status_owner" on public.orders;
revoke update on public.orders from authenticated;
