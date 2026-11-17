create or replace function public.get_shop(p_id uuid)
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
  is_approved boolean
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
    s.is_approved
  from public.shops s
  where s.id = p_id;
$$;

grant execute on function public.get_shop(uuid) to anon, authenticated;
