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
  v_point geography;
  v_phone text;
  v_address text;
  v_note text;
  v_elem jsonb;
  v_qty int;
  v_row record;
  v_product public.products%rowtype;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'cart is empty';
  end if;

  if jsonb_array_length(p_items) > 30 then
    raise exception 'cart is too large';
  end if;

  v_address := trim(coalesce(p_address, ''));
  if char_length(v_address) < 5 or char_length(v_address) > 300 then
    raise exception 'invalid address';
  end if;

  v_phone := regexp_replace(coalesce(p_phone, ''), '[\s-]', '', 'g');
  if v_phone ~ '^(\+88|88)01[3-9][0-9]{8}$' then
    v_phone := right(v_phone, 11);
  end if;
  if v_phone !~ '^01[3-9][0-9]{8}$' then
    raise exception 'invalid phone';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if v_note is not null and char_length(v_note) > 300 then
    raise exception 'note too long';
  end if;

  if p_lat is null or p_lng is null
     or p_lat not between -90 and 90
     or p_lng not between -180 and 180 then
    raise exception 'invalid location';
  end if;
  v_point := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;

  if exists (
    select 1 from public.shops
    where id = p_shop_id and owner_id = auth.uid()
  ) then
    raise exception 'own shop';
  end if;

  if (
    select count(*) from public.orders
    where customer_id = auth.uid()
      and created_at > now() - interval '10 minutes'
  ) >= 5 then
    raise exception 'too many orders';
  end if;

  if not exists (
    select 1 from public.shops s
    where s.id = p_shop_id
      and s.is_approved
      and s.is_open
      and ST_DWithin(s.location, v_point, s.delivery_radius_m)
  ) then
    raise exception 'shop is not available for this location';
  end if;

  for v_elem in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_elem->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 50 then
      raise exception 'invalid quantity';
    end if;
  end loop;

  insert into public.orders (
    customer_id, shop_id, total, delivery_address,
    delivery_location, phone, note
  )
  values (auth.uid(), p_shop_id, 0, v_address, v_point, v_phone, v_note)
  returning id into v_order_id;

  for v_row in
    select (e.value->>'product_id')::uuid as product_id,
           sum((e.value->>'qty')::int)::int as qty
    from jsonb_array_elements(p_items) as e(value)
    group by 1
  loop
    if v_row.qty > 50 then
      raise exception 'invalid quantity';
    end if;

    select * into v_product
    from public.products
    where id = v_row.product_id
      and shop_id = p_shop_id
      and in_stock;

    if not found then
      raise exception 'product unavailable';
    end if;

    insert into public.order_items (
      order_id, product_id, product_name, qty, price_at_order
    )
    values (v_order_id, v_product.id, v_product.name, v_row.qty, v_product.price);

    v_total := v_total + v_product.price * v_row.qty;
  end loop;

  update public.orders set total = v_total where id = v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.place_order(uuid, jsonb, text, double precision, double precision, text, text) from public, anon;
grant execute on function public.place_order(uuid, jsonb, text, double precision, double precision, text, text) to authenticated;

create or replace function public.cancel_my_order(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  update public.orders
  set status = 'cancelled'
  where id = p_id
    and customer_id = auth.uid()
    and status = 'pending';

  if not found then
    raise exception 'cannot cancel';
  end if;
end;
$$;

revoke all on function public.cancel_my_order(uuid) from public, anon;
grant execute on function public.cancel_my_order(uuid) to authenticated;
