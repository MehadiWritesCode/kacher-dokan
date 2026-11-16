alter table public.products
  add column if not exists unit text not null default 'piece';

alter table public.products drop constraint if exists products_unit_check;
alter table public.products add constraint products_unit_check
  check (unit in ('kg', 'g', 'l', 'ml', 'piece', 'dozen', 'pack'));

alter table public.products drop constraint if exists products_category_check;
alter table public.products add constraint products_category_check
  check (
    category is null or category in (
      'grocery', 'vegetables', 'fruits', 'meat_fish', 'dairy', 'bakery',
      'snacks', 'beverages', 'household', 'personal_care', 'medicine',
      'stationery', 'other'
    )
  );

alter table public.products drop constraint if exists products_name_len;
alter table public.products add constraint products_name_len
  check (char_length(trim(name)) between 1 and 120);

alter table public.products drop constraint if exists products_price_max;
alter table public.products add constraint products_price_max
  check (price <= 1000000);

create index if not exists products_shop_stock_idx
  on public.products (shop_id, in_stock);

-- Storage bucket for product photos (public read, 2 MB, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Users can only write inside their own folder: <user id>/<file>
drop policy if exists "product_images_insert_own" on storage.objects;
create policy "product_images_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "product_images_select_own" on storage.objects;
create policy "product_images_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "product_images_delete_own" on storage.objects;
create policy "product_images_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
