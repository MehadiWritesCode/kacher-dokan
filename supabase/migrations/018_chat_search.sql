-- Keyword search: any word can match, filler words are ignored, best match first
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
    select coalesce(array(
      select replace(replace(replace(t, '\', '\\'), '%', '\%'), '_', '\_')
      from unnest(
        regexp_split_to_array(lower(trim(coalesce(p_query, ''))), '[\s,;:/|()?!.।-]+')
      ) as t
      where char_length(t) >= 2
        and t <> all (array[
          'ache','achhe','ase','ki','koi','kothay','dao','den','dau','chai',
          'amar','amake','ei','ta','ti','tai','kono','konta','dam','koto',
          'the','is','are','any','do','you','have','for','me','to','in','of',
          'কি','আছে','কোথায়','দাও','চাই','আমার','এই','কত','দাম'
        ])
      limit 5
    ), '{}'::text[]) as toks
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
                else ST_DWithin(s.location, pt.g, s.delivery_radius_m) end as delivers,
           (
             select count(*) from unnest(q.toks) as k
             where p.name ilike '%' || k || '%'
                or coalesce(p.description, '') ilike '%' || k || '%'
           ) as score
    from public.products p
    join public.shops s on s.id = p.shop_id and s.is_approved
    cross join q
    cross join pt
    where cardinality(q.toks) > 0
  )
  select product_id, product_name, price, unit, in_stock,
         shop_id, shop_name, shop_open, distance_m, delivers
  from hits
  where score > 0
  order by score desc, coalesce(delivers, true) desc, in_stock desc,
           shop_open desc, distance_m asc nulls last
  limit 20;
$$;

-- Fallback when a search is empty: a small catalog the model can match by itself
create or replace function public.browse_products(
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
  with pt as (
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
    cross join pt
    where p.in_stock
  )
  select * from hits
  order by coalesce(delivers, true) desc, shop_open desc,
           distance_m asc nulls last, product_name
  limit 15;
$$;

revoke all on function public.search_products(text, double precision, double precision) from public, anon;
revoke all on function public.browse_products(double precision, double precision) from public, anon;
grant execute on function public.search_products(text, double precision, double precision) to authenticated;
grant execute on function public.browse_products(double precision, double precision) to authenticated;
