-- Saved addresses
alter table public.addresses
  add column if not exists is_default boolean not null default false;

create index if not exists addresses_user_idx
  on public.addresses (user_id, created_at desc);

-- All writes go through the functions below (limit of 5, validation, one default)
revoke insert, update on public.addresses from authenticated, anon;

create or replace function public.list_my_addresses()
returns table (
  id uuid,
  label text,
  details text,
  lat double precision,
  lng double precision,
  is_default boolean
)
language sql
stable
security invoker
set search_path = public
as $$
  select a.id, a.label, a.details,
         ST_Y(a.location::geometry), ST_X(a.location::geometry),
         a.is_default
  from public.addresses a
  where a.user_id = auth.uid()
  order by a.is_default desc, a.created_at desc;
$$;

create or replace function public.save_my_address(
  p_label text,
  p_details text,
  p_lat double precision,
  p_lng double precision,
  p_default boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_details text := trim(coalesce(p_details, ''));
  v_label text := nullif(trim(coalesce(p_label, '')), '');
  v_point geography;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if char_length(v_details) < 5 or char_length(v_details) > 300 then
    raise exception 'invalid address';
  end if;
  if v_label is not null and char_length(v_label) > 30 then
    raise exception 'invalid label';
  end if;
  if p_lat is null or p_lng is null
     or p_lat not between -90 and 90
     or p_lng not between -180 and 180 then
    raise exception 'invalid location';
  end if;
  v_point := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;

  -- Same text again: update instead of creating a duplicate
  select a.id into v_id
  from public.addresses a
  where a.user_id = auth.uid()
    and lower(trim(a.details)) = lower(v_details);

  if v_id is null then
    if (select count(*) from public.addresses where user_id = auth.uid()) >= 5 then
      raise exception 'too many addresses';
    end if;
    insert into public.addresses (user_id, label, details, location)
    values (auth.uid(), v_label, v_details, v_point)
    returning id into v_id;
  else
    update public.addresses
    set label = coalesce(v_label, label), location = v_point
    where id = v_id;
  end if;

  if coalesce(p_default, false)
     or not exists (
       select 1 from public.addresses
       where user_id = auth.uid() and is_default
     ) then
    update public.addresses set is_default = (id = v_id)
    where user_id = auth.uid();
  end if;

  return v_id;
end;
$$;

create or replace function public.delete_my_address(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_was_default boolean;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  delete from public.addresses
  where id = p_id and user_id = auth.uid()
  returning is_default into v_was_default;

  if not found then
    raise exception 'address not found';
  end if;

  if v_was_default then
    update public.addresses set is_default = true
    where id = (
      select id from public.addresses
      where user_id = auth.uid()
      order by created_at desc
      limit 1
    );
  end if;
end;
$$;

create or replace function public.set_default_address(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not exists (
    select 1 from public.addresses where id = p_id and user_id = auth.uid()
  ) then
    raise exception 'address not found';
  end if;
  update public.addresses set is_default = (id = p_id)
  where user_id = auth.uid();
end;
$$;

revoke all on function public.list_my_addresses() from public, anon;
revoke all on function public.save_my_address(text, text, double precision, double precision, boolean) from public, anon;
revoke all on function public.delete_my_address(uuid) from public, anon;
revoke all on function public.set_default_address(uuid) from public, anon;
grant execute on function public.list_my_addresses() to authenticated;
grant execute on function public.save_my_address(text, text, double precision, double precision, boolean) to authenticated;
grant execute on function public.delete_my_address(uuid) to authenticated;
grant execute on function public.set_default_address(uuid) to authenticated;

-- Chatbot: product search across shops (RLS applies, so only approved shops)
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
           s.id as shop_id, s.name as shop_name, s.is_open as shop_open,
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

revoke all on function public.search_products(text, double precision, double precision) from public, anon;
grant execute on function public.search_products(text, double precision, double precision) to authenticated;

-- Chatbot: per-user quota kept in the database
create table if not exists public.chat_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists chat_usage_user_idx
  on public.chat_usage (user_id, created_at desc);

alter table public.chat_usage enable row level security;
revoke all on public.chat_usage from anon, authenticated;

create or replace function public.consume_chat_quota()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recent int;
  v_day int;
begin
  if auth.uid() is null then
    return false;
  end if;

  select count(*) filter (where created_at > now() - interval '10 minutes'),
         count(*)
  into v_recent, v_day
  from public.chat_usage
  where user_id = auth.uid() and created_at > now() - interval '1 day';

  if v_recent >= 20 or v_day >= 100 then
    return false;
  end if;

  insert into public.chat_usage (user_id) values (auth.uid());
  delete from public.chat_usage
  where user_id = auth.uid() and created_at < now() - interval '2 days';

  return true;
end;
$$;

revoke all on function public.consume_chat_quota() from public, anon;
grant execute on function public.consume_chat_quota() to authenticated;
