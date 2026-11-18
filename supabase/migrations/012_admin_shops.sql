alter table public.shops add column if not exists review_note text;
alter table public.shops add column if not exists reviewed_at timestamptz;

-- Admin list. Returns nothing for non-admins.
create or replace function public.admin_list_shops()
returns table (
  id uuid,
  name text,
  description text,
  image_url text,
  address text,
  lat double precision,
  lng double precision,
  delivery_radius_m int,
  is_open boolean,
  is_approved boolean,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz,
  owner_name text,
  owner_phone text,
  owner_email text,
  product_count bigint,
  order_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id,
    s.name,
    s.description,
    s.image_url,
    s.address,
    ST_Y(s.location::geometry),
    ST_X(s.location::geometry),
    s.delivery_radius_m,
    s.is_open,
    s.is_approved,
    s.review_note,
    s.reviewed_at,
    s.created_at,
    pr.full_name,
    pr.phone,
    u.email::text,
    (select count(*) from public.products p where p.shop_id = s.id),
    (select count(*) from public.orders o where o.shop_id = s.id)
  from public.shops s
  join public.profiles pr on pr.id = s.owner_id
  left join auth.users u on u.id = s.owner_id
  where public.is_admin()
  order by s.created_at desc;
$$;

revoke all on function public.admin_list_shops() from public, anon;
grant execute on function public.admin_list_shops() to authenticated;

-- Approve, or reject/suspend with a required reason
create or replace function public.set_shop_review(
  p_id uuid,
  p_approved boolean,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;

  if not p_approved
     and (v_note is null or char_length(v_note) < 3 or char_length(v_note) > 300) then
    raise exception 'note required';
  end if;

  update public.shops
  set is_approved = p_approved,
      review_note = case when p_approved then null else v_note end,
      reviewed_at = now()
  where id = p_id;

  if not found then
    raise exception 'shop not found';
  end if;
end;
$$;

revoke all on function public.set_shop_review(uuid, boolean, text) from public, anon;
grant execute on function public.set_shop_review(uuid, boolean, text) to authenticated;

-- A rejected shop goes back to "pending" when its owner saves changes
create or replace function public.shops_resubmit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and not public.is_admin()
     and old.is_approved = false
     and old.review_note is not null then
    new.review_note := null;
    new.reviewed_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists shops_resubmit_trigger on public.shops;
create trigger shops_resubmit_trigger
  before update on public.shops
  for each row execute function public.shops_resubmit();

-- Owner sees the review note too (return type changed, so recreate)
drop function if exists public.get_my_shop();
create function public.get_my_shop()
returns table (
  id uuid,
  name text,
  description text,
  image_url text,
  address text,
  lat double precision,
  lng double precision,
  delivery_radius_m int,
  is_open boolean,
  is_approved boolean,
  review_note text
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    s.id,
    s.name,
    s.description,
    s.image_url,
    s.address,
    ST_Y(s.location::geometry),
    ST_X(s.location::geometry),
    s.delivery_radius_m,
    s.is_open,
    s.is_approved,
    s.review_note
  from public.shops s
  where s.owner_id = auth.uid()
  limit 1;
$$;

revoke all on function public.get_my_shop() from public, anon;
grant execute on function public.get_my_shop() to authenticated;
