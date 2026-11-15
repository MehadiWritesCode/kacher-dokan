
create or replace function public.nearby_shops(
  user_lat double precision,
  user_lng double precision
)
returns table (
  id uuid,
  name text,
  image_url text,
  lat double precision,
  lng double precision,
  delivery_radius_m int,
  is_open boolean,
  distance_m double precision
)
language sql
stable
as $$
  select
    s.id,
    s.name,
    s.image_url,
    ST_Y(s.location::geometry),
    ST_X(s.location::geometry),
    s.delivery_radius_m,
    s.is_open,
    ST_Distance(
      s.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
    )
  from public.shops s
  where s.is_approved = true
    and ST_DWithin(
      s.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
      s.delivery_radius_m
    )
  order by 8;
$$;

-- SECURE FUNCTIONS
create or replace function public.place_order(
  p_shop_id uuid,
  p_items jsonb,
  p_address text,
  p_lat double precision,
  p_lng double precision,
  p_phone text,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_total numeric := 0;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty int;
  v_point geography;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'cart is empty';
  end if;

  v_point := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;

  if not exists (
    select 1 from public.shops s
    where s.id = p_shop_id
      and s.is_approved
      and s.is_open
      and ST_DWithin(s.location, v_point, s.delivery_radius_m)
  ) then
    raise exception 'shop is not available for this location';
  end if;

  insert into public.orders (
    customer_id, shop_id, total, delivery_address, delivery_location, phone, note
  )
  values (auth.uid(), p_shop_id, 0, p_address, v_point, p_phone, p_note)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 then
      raise exception 'invalid quantity';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid
      and shop_id = p_shop_id
      and in_stock;

    if not found then
      raise exception 'product unavailable';
    end if;

    insert into public.order_items (order_id, product_id, product_name, qty, price_at_order)
    values (v_order_id, v_product.id, v_product.name, v_qty, v_product.price);

    v_total := v_total + v_product.price * v_qty;
  end loop;

  update public.orders set total = v_total where id = v_order_id;

  return v_order_id;
end;
$$;

-- ADMIN  APROVE SHOP
create or replace function public.set_shop_approval(p_shop_id uuid, p_approved boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  update public.shops set is_approved = p_approved where id = p_shop_id;
end;
$$;
