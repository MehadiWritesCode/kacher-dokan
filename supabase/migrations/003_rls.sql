alter table public.profiles    enable row level security;
alter table public.shops       enable row level security;
alter table public.products    enable row level security;
alter table public.addresses   enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- COLUMN-LEVEL
revoke insert, update on public.profiles from authenticated, anon;
grant update (full_name, phone) on public.profiles to authenticated;

revoke insert, update on public.shops from authenticated, anon;
grant insert (owner_id, name, description, image_url, address, location, delivery_radius_m, is_open)
  on public.shops to authenticated;
grant update (name, description, image_url, address, location, delivery_radius_m, is_open)
  on public.shops to authenticated;

revoke insert, update on public.orders from authenticated, anon;
grant update (status) on public.orders to authenticated;

revoke insert, update on public.order_items from authenticated, anon;

-- PROFILES
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- SHOPS
create policy "shops_select" on public.shops
  for select to anon, authenticated
  using (is_approved or owner_id = auth.uid() or public.is_admin());

create policy "shops_insert_owner" on public.shops
  for insert to authenticated
  with check (
    owner_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'shopkeeper')
  );

create policy "shops_update_owner" on public.shops
  for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "shops_delete_owner" on public.shops
  for delete to authenticated
  using (owner_id = auth.uid());

-- PRODUCTS
create policy "products_select" on public.products
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.shops s
      where s.id = shop_id
        and (s.is_approved or s.owner_id = auth.uid() or public.is_admin())
    )
  );

create policy "products_write_owner" on public.products
  for all to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));

-- ADDRESSES
create policy "addresses_own" on public.addresses
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ORDERS
create policy "orders_select" on public.orders
  for select to authenticated
  using (
    customer_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid())
  );

create policy "orders_update_status_owner" on public.orders
  for update to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = auth.uid()));

-- ORDER ITEMS
create policy "order_items_select" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (
          o.customer_id = auth.uid()
          or public.is_admin()
          or exists (select 1 from public.shops s where s.id = o.shop_id and s.owner_id = auth.uid())
        )
    )
  );

-- REALTIME: NEW ORDER LIVE
alter publication supabase_realtime add table public.orders;
