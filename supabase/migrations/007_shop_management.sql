-- One shop per owner (MVP rule)
create unique index if not exists shops_one_per_owner on public.shops (owner_id);

-- Read my shop with lat/lng as plain numbers
create or replace function public.get_my_shop()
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
  where s.owner_id = auth.uid()
  limit 1;
$$;

-- Create or update my shop. is_approved is never touched here.
create or replace function public.save_my_shop(
  p_name text,
  p_lat double precision,
  p_lng double precision,
  p_radius int,
  p_is_open boolean,
  p_description text default null,
  p_address text default null,
  p_image_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_point geography;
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

  v_point := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;

  select s.id into v_id from public.shops s where s.owner_id = auth.uid();

  if v_id is null then
    insert into public.shops (
      owner_id, name, description, image_url, address,
      location, delivery_radius_m, is_open
    )
    values (
      auth.uid(),
      trim(p_name),
      nullif(trim(coalesce(p_description, '')), ''),
      p_image_url,
      nullif(trim(coalesce(p_address, '')), ''),
      v_point,
      p_radius,
      coalesce(p_is_open, true)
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
        is_open = coalesce(p_is_open, true)
    where id = v_id;
  end if;

  return v_id;
end;
$$;

revoke all on function public.get_my_shop() from public, anon;
grant execute on function public.get_my_shop() to authenticated;

revoke all on function public.save_my_shop(text, double precision, double precision, int, boolean, text, text, text) from public, anon;
grant execute on function public.save_my_shop(text, double precision, double precision, int, boolean, text, text, text) to authenticated;

-- Storage bucket for shop photos (public read, 2 MB, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'shop-images',
  'shop-images',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Users can only write inside their own folder: <user id>/<file>
drop policy if exists "shop_images_insert_own" on storage.objects;
create policy "shop_images_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'shop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "shop_images_select_own" on storage.objects;
create policy "shop_images_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'shop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "shop_images_delete_own" on storage.objects;
create policy "shop_images_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'shop-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
