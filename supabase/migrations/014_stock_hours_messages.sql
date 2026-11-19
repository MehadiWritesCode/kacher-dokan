-- =========================================================
-- 1. Stock quantity
-- =========================================================
alter table public.products add column if not exists stock_qty integer;

alter table public.products drop constraint if exists products_stock_qty_check;
alter table public.products add constraint products_stock_qty_check
  check (stock_qty is null or (stock_qty >= 0 and stock_qty <= 100000));

-- Tracked stock at 0 is always out of stock.
-- Going from 0/untracked to a positive number turns the product back on.
create or replace function public.products_sync_stock()
returns trigger
language plpgsql
as $$
begin
  if new.stock_qty is null then
    return new;
  end if;

  if new.stock_qty = 0 then
    new.in_stock := false;
  elsif tg_op = 'UPDATE' and coalesce(old.stock_qty, 0) = 0 then
    new.in_stock := true;
  end if;

  return new;
end;
$$;

drop trigger if exists products_sync_stock_trigger on public.products;
create trigger products_sync_stock_trigger
  before insert or update on public.products
  for each row execute function public.products_sync_stock();

-- Rejected or cancelled orders give their quantity back
create or replace function public.orders_restore_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('rejected', 'cancelled')
     and old.status not in ('rejected', 'cancelled') then
    update public.products p
    set stock_qty = least(100000, p.stock_qty + oi.qty)
    from (
      select product_id, sum(qty)::int as qty
      from public.order_items
      where order_id = new.id and product_id is not null
      group by product_id
    ) oi
    where p.id = oi.product_id and p.stock_qty is not null;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_restore_stock_trigger on public.orders;
create trigger orders_restore_stock_trigger
  after update of status on public.orders
  for each row execute function public.orders_restore_stock();

-- =========================================================
-- 2. Opening hours
-- =========================================================
alter table public.shops
  add column if not exists hours_enabled boolean not null default false;

create table if not exists public.shop_hours (
  shop_id uuid not null references public.shops(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  open_time time not null,
  close_time time not null,
  primary key (shop_id, weekday)
);

alter table public.shop_hours enable row level security;
revoke insert, update, delete on public.shop_hours from authenticated, anon;

drop policy if exists "shop_hours_select" on public.shop_hours;
create policy "shop_hours_select" on public.shop_hours
  for select to anon, authenticated
  using (true);

-- weekday follows Postgres dow: 0 = Sunday ... 6 = Saturday.
-- close <= open means the shop closes after midnight (00:00-00:00 = 24 hours).
create or replace function public.shop_is_open(p_shop_id uuid)
returns boolean
language sql
stable
set search_path = public
as $$
  with now_local as (
    select (now() at time zone 'Asia/Dhaka') as ts
  )
  select coalesce((
    select s.is_open and (
      not s.hours_enabled
      or exists (
        select 1
        from public.shop_hours h
        where h.shop_id = s.id
          and (
            (
              h.weekday = extract(dow from n.ts)::int
              and (
                (h.close_time > h.open_time
                  and n.ts::time >= h.open_time
                  and n.ts::time < h.close_time)
                or (h.close_time <= h.open_time and n.ts::time >= h.open_time)
              )
            )
            or (
              h.weekday = (extract(dow from n.ts)::int + 6) % 7
              and h.close_time <= h.open_time
              and n.ts::time < h.close_time
            )
          )
      )
    )
    from public.shops s, now_local n
    where s.id = p_shop_id
  ), false);
$$;

grant execute on function public.shop_is_open(uuid) to anon, authenticated;

-- nearby_shops now reports the effective open state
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
set search_path = public
as $$
  select
    s.id,
    s.name,
    s.image_url,
    ST_Y(s.location::geometry),
    ST_X(s.location::geometry),
    s.delivery_radius_m,
    public.shop_is_open(s.id),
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

-- Public shop page: effective open state, hours and ownership flag
drop function if exists public.get_shop(uuid);
create function public.get_shop(p_id uuid)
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
  hours_enabled boolean,
  hours jsonb,
  is_owner boolean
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
    public.shop_is_open(s.id),
    s.is_approved,
    s.hours_enabled,
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'weekday', h.weekday,
          'open', to_char(h.open_time, 'HH24:MI'),
          'close', to_char(h.close_time, 'HH24:MI')
        ) order by h.weekday
      )
      from public.shop_hours h
      where h.shop_id = s.id
    ), '[]'::jsonb),
    coalesce(s.owner_id = auth.uid(), false)
  from public.shops s
  where s.id = p_id;
$$;

grant execute on function public.get_shop(uuid) to anon, authenticated;

-- Owner view: manual switch, schedule, and the effective state right now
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
  review_note text,
  hours_enabled boolean,
  hours jsonb,
  is_open_now boolean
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
    s.review_note,
    s.hours_enabled,
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'weekday', h.weekday,
          'open', to_char(h.open_time, 'HH24:MI'),
          'close', to_char(h.close_time, 'HH24:MI')
        ) order by h.weekday
      )
      from public.shop_hours h
      where h.shop_id = s.id
    ), '[]'::jsonb),
    public.shop_is_open(s.id)
  from public.shops s
  where s.owner_id = auth.uid()
  limit 1;
$$;

revoke all on function public.get_my_shop() from public, anon;
grant execute on function public.get_my_shop() to authenticated;

-- save_my_shop gains hours (old signature is dropped to avoid an overload)
drop function if exists public.save_my_shop(text, double precision, double precision, int, boolean, text, text, text);
create function public.save_my_shop(
  p_name text,
  p_lat double precision,
  p_lng double precision,
  p_radius int,
  p_is_open boolean,
  p_description text default null,
  p_address text default null,
  p_image_url text default null,
  p_hours_enabled boolean default false,
  p_hours jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_point geography;
  v_elem jsonb;
  v_wd int;
  v_seen int[] := '{}';
  v_rows int := 0;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'shopkeeper'
  ) then
    raise exception 'shopkeepers only';
  end if;

  if char_length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'invalid name';
  end if;

  if p_lat is null or p_lng is null
     or p_lat not between -90 and 90
     or p_lng not between -180 and 180 then
    raise exception 'invalid location';
  end if;

  if p_hours is null
     or jsonb_typeof(p_hours) <> 'array'
     or jsonb_array_length(p_hours) > 7 then
    raise exception 'invalid hours';
  end if;

  v_point := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;

  select s.id into v_id from public.shops s where s.owner_id = auth.uid();

  if v_id is null then
    insert into public.shops (
      owner_id, name, description, image_url, address,
      location, delivery_radius_m, is_open, hours_enabled
    )
    values (
      auth.uid(),
      trim(p_name),
      nullif(trim(coalesce(p_description, '')), ''),
      p_image_url,
      nullif(trim(coalesce(p_address, '')), ''),
      v_point,
      p_radius,
      coalesce(p_is_open, true),
      coalesce(p_hours_enabled, false)
    )
    returning id into v_id;
  else
    update public.shops
    set name = trim(p_name),
        description = nullif(trim(coalesce(p_description, '')), ''),
        image_url = p_image_url,
        address = nullif(trim(coalesce(p_address, '')), ''),
        location = v_point,
        delivery_radius_m = p_radius,
        is_open = coalesce(p_is_open, true),
        hours_enabled = coalesce(p_hours_enabled, false)
    where id = v_id;
  end if;

  delete from public.shop_hours where shop_id = v_id;

  for v_elem in select * from jsonb_array_elements(p_hours)
  loop
    v_wd := (v_elem->>'weekday')::int;

    if v_wd is null or v_wd not between 0 and 6 or v_wd = any(v_seen) then
      raise exception 'invalid hours';
    end if;
    if coalesce(v_elem->>'open', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
       or coalesce(v_elem->>'close', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
      raise exception 'invalid hours';
    end if;

    insert into public.shop_hours (shop_id, weekday, open_time, close_time)
    values (v_id, v_wd, (v_elem->>'open')::time, (v_elem->>'close')::time);

    v_seen := v_seen || v_wd;
    v_rows := v_rows + 1;
  end loop;

  if coalesce(p_hours_enabled, false) and v_rows = 0 then
    raise exception 'invalid hours';
  end if;

  return v_id;
end;
$$;

revoke all on function public.save_my_shop(text, double precision, double precision, int, boolean, text, text, text, boolean, jsonb) from public, anon;
grant execute on function public.save_my_shop(text, double precision, double precision, int, boolean, text, text, text, boolean, jsonb) to authenticated;

-- Chatbot product search: effective open state
create or replace function public.search_products(
  p_query text,
  p_lat double precision default null,
  p_lng double precision default null
)
returns table (
  product_id uuid,
  product_name text,
  price numeric,
  unit text,
  in_stock boolean,
  shop_id uuid,
  shop_name text,
  shop_open boolean,
  distance_m double precision,
  delivers boolean
)
language sql
stable
security invoker
set search_path = public
as $$
  with q as (
    select replace(replace(replace(trim(coalesce(p_query, '')), '\', '\\'), '%', '\%'), '_', '\_') as t
  ),
  pt as (
    select case when p_lat is not null and p_lng is not null
      then ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography end as g
  ),
  hits as (
    select p.id as product_id, p.name as product_name, p.price, p.unit, p.in_stock,
           s.id as shop_id, s.name as shop_name,
           public.shop_is_open(s.id) as shop_open,
           case when pt.g is null then null
                else ST_Distance(s.location, pt.g) end as distance_m,
           case when pt.g is null then null
                else ST_DWithin(s.location, pt.g, s.delivery_radius_m) end as delivers
    from public.products p
    join public.shops s on s.id = p.shop_id and s.is_approved
    cross join q
    cross join pt
    where char_length(q.t) >= 2
      and (p.name ilike '%' || q.t || '%'
           or coalesce(p.description, '') ilike '%' || q.t || '%')
  )
  select * from hits
  order by coalesce(delivers, true) desc, in_stock desc, shop_open desc,
           distance_m asc nulls last
  limit 20;
$$;

-- place_order: schedule-aware open check, stock check and stock decrement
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
    where s.id = p_shop_id and s.is_approved
  ) then
    raise exception 'shop is not available for this location';
  end if;

  if not public.shop_is_open(p_shop_id) then
    raise exception 'shop is closed';
  end if;

  if not exists (
    select 1 from public.shops s
    where s.id = p_shop_id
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

  -- Ordered by product id so concurrent orders lock rows in the same order
  for v_row in
    select (e.value->>'product_id')::uuid as product_id,
           sum((e.value->>'qty')::int)::int as qty
    from jsonb_array_elements(p_items) as e(value)
    group by 1
    order by 1
  loop
    if v_row.qty > 50 then
      raise exception 'invalid quantity';
    end if;

    select * into v_product
    from public.products
    where id = v_row.product_id
      and shop_id = p_shop_id
      and in_stock
    for update;

    if not found then
      raise exception 'product unavailable';
    end if;

    if v_product.stock_qty is not null then
      if v_product.stock_qty < v_row.qty then
        raise exception 'insufficient stock';
      end if;
      update public.products
      set stock_qty = stock_qty - v_row.qty
      where id = v_product.id;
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

-- =========================================================
-- 3. Messaging (customer <-> shop)
-- =========================================================
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  last_message_at timestamptz not null default now(),
  last_message_preview text,
  customer_unread int not null default 0,
  shop_unread int not null default 0,
  created_at timestamptz not null default now(),
  unique (shop_id, customer_id)
);

create index if not exists conversations_customer_idx
  on public.conversations (customer_id, last_message_at desc);
create index if not exists conversations_shop_idx
  on public.conversations (shop_id, last_message_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx
  on public.messages (conversation_id, created_at);
create index if not exists messages_sender_idx
  on public.messages (sender_id, created_at desc);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

revoke all on public.conversations from anon, authenticated;
revoke all on public.messages from anon, authenticated;
grant select on public.conversations to authenticated;
grant select on public.messages to authenticated;

drop policy if exists "conversations_select" on public.conversations;
create policy "conversations_select" on public.conversations
  for select to authenticated
  using (
    customer_id = auth.uid()
    or exists (
      select 1 from public.shops s
      where s.id = shop_id and s.owner_id = auth.uid()
    )
  );

drop policy if exists "messages_select" on public.messages;
create policy "messages_select" on public.messages
  for select to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = conversation_id
        and (
          c.customer_id = auth.uid()
          or exists (
            select 1 from public.shops s
            where s.id = c.shop_id and s.owner_id = auth.uid()
          )
        )
    )
  );

create or replace function public.messages_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer uuid;
begin
  select customer_id into v_customer
  from public.conversations
  where id = new.conversation_id;

  update public.conversations
  set last_message_at = new.created_at,
      last_message_preview = left(regexp_replace(new.body, '\s+', ' ', 'g'), 120),
      customer_unread = customer_unread
        + case when new.sender_id = v_customer then 0 else 1 end,
      shop_unread = shop_unread
        + case when new.sender_id = v_customer then 1 else 0 end
  where id = new.conversation_id;

  return new;
end;
$$;

drop trigger if exists messages_after_insert_trigger on public.messages;
create trigger messages_after_insert_trigger
  after insert on public.messages
  for each row execute function public.messages_after_insert();

create or replace function public.start_conversation(p_shop_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if not exists (
    select 1 from public.shops where id = p_shop_id and is_approved
  ) then
    raise exception 'shop not found';
  end if;

  if exists (
    select 1 from public.shops where id = p_shop_id and owner_id = auth.uid()
  ) then
    raise exception 'own shop';
  end if;

  insert into public.conversations (shop_id, customer_id)
  values (p_shop_id, auth.uid())
  on conflict (shop_id, customer_id) do update set shop_id = excluded.shop_id
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.send_message(
  p_conversation_id uuid,
  p_body text
)
returns public.messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_body text := trim(coalesce(p_body, ''));
  v_conv public.conversations%rowtype;
  v_owner uuid;
  v_msg public.messages;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if char_length(v_body) < 1 or char_length(v_body) > 1000 then
    raise exception 'invalid message';
  end if;

  select * into v_conv from public.conversations where id = p_conversation_id;
  if not found then
    raise exception 'conversation not found';
  end if;

  select owner_id into v_owner from public.shops where id = v_conv.shop_id;
  if auth.uid() <> v_conv.customer_id and auth.uid() is distinct from v_owner then
    raise exception 'conversation not found';
  end if;

  if (
    select count(*) from public.messages
    where sender_id = auth.uid()
      and created_at > now() - interval '1 minute'
  ) >= 20 then
    raise exception 'too many messages';
  end if;

  insert into public.messages (conversation_id, sender_id, body)
  values (p_conversation_id, auth.uid(), v_body)
  returning * into v_msg;

  return v_msg;
end;
$$;

create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  update public.conversations c
  set customer_unread = case
        when c.customer_id = auth.uid() then 0 else c.customer_unread end,
      shop_unread = case
        when exists (
          select 1 from public.shops s
          where s.id = c.shop_id and s.owner_id = auth.uid()
        ) then 0 else c.shop_unread end
  where c.id = p_conversation_id
    and (
      (c.customer_id = auth.uid() and c.customer_unread > 0)
      or (
        c.shop_unread > 0
        and exists (
          select 1 from public.shops s
          where s.id = c.shop_id and s.owner_id = auth.uid()
        )
      )
    );
end;
$$;

create or replace function public.get_conversation(p_id uuid)
returns table (
  id uuid,
  shop_id uuid,
  shop_name text,
  shop_image_url text,
  customer_id uuid,
  customer_name text,
  as_shop boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.shop_id, s.name, s.image_url, c.customer_id,
         nullif(trim(p.full_name), ''),
         (s.owner_id = auth.uid())
  from public.conversations c
  join public.shops s on s.id = c.shop_id
  join public.profiles p on p.id = c.customer_id
  where c.id = p_id
    and (c.customer_id = auth.uid() or s.owner_id = auth.uid());
$$;

create or replace function public.list_conversations()
returns table (
  id uuid,
  shop_id uuid,
  shop_name text,
  shop_image_url text,
  customer_name text,
  as_shop boolean,
  last_message_at timestamptz,
  last_message_preview text,
  unread int
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.shop_id, s.name, s.image_url,
         nullif(trim(p.full_name), ''),
         (s.owner_id = auth.uid()),
         c.last_message_at,
         c.last_message_preview,
         case when s.owner_id = auth.uid()
              then c.shop_unread else c.customer_unread end
  from public.conversations c
  join public.shops s on s.id = c.shop_id
  join public.profiles p on p.id = c.customer_id
  where c.last_message_preview is not null
    and (c.customer_id = auth.uid() or s.owner_id = auth.uid())
  order by c.last_message_at desc
  limit 100;
$$;

create or replace function public.my_unread_count()
returns int
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(
    case when s.owner_id = auth.uid()
         then c.shop_unread else c.customer_unread end
  ), 0)::int
  from public.conversations c
  join public.shops s on s.id = c.shop_id
  where c.customer_id = auth.uid() or s.owner_id = auth.uid();
$$;

revoke all on function public.start_conversation(uuid) from public, anon;
revoke all on function public.send_message(uuid, text) from public, anon;
revoke all on function public.mark_conversation_read(uuid) from public, anon;
revoke all on function public.get_conversation(uuid) from public, anon;
revoke all on function public.list_conversations() from public, anon;
revoke all on function public.my_unread_count() from public, anon;
grant execute on function public.start_conversation(uuid) to authenticated;
grant execute on function public.send_message(uuid, text) to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.get_conversation(uuid) to authenticated;
grant execute on function public.list_conversations() to authenticated;
grant execute on function public.my_unread_count() to authenticated;

-- Realtime for the inbox and the thread
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;
end $$;
