create extension if not exists postgis;

-- ENUMS
create type public.user_role as enum ('customer', 'shopkeeper', 'admin');
create type public.order_status as enum (
  'pending', 'accepted', 'rejected', 'out_for_delivery', 'delivered', 'cancelled'
);

-- PROFILES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'customer',
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);


create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    case
      when new.raw_user_meta_data->>'role' = 'shopkeeper' then 'shopkeeper'::public.user_role
      else 'customer'::public.user_role
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ADMIN CHECK HELPER
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- SHOPS
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  image_url text,
  address text,
  location geography(Point, 4326) not null,
  delivery_radius_m int not null default 2000
    check (delivery_radius_m between 100 and 20000),
  is_open boolean not null default true,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create index shops_location_idx on public.shops using gist (location);
create index shops_owner_idx on public.shops (owner_id);

-- PRODUCTS
create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  description text,
  price numeric(10,2) not null check (price >= 0),
  image_url text,
  category text,
  in_stock boolean not null default true,
  created_at timestamptz not null default now()
);

create index products_shop_idx on public.products (shop_id);

-- ADDRESSES
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text,
  details text not null,
  location geography(Point, 4326) not null,
  created_at timestamptz not null default now()
);

-- ORDERS
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  shop_id uuid not null references public.shops(id),
  status public.order_status not null default 'pending',
  total numeric(10,2) not null default 0,
  delivery_address text not null,
  delivery_location geography(Point, 4326) not null,
  phone text not null,
  note text,
  payment_method text not null default 'cod',
  created_at timestamptz not null default now()
);

create index orders_shop_idx on public.orders (shop_id, created_at desc);
create index orders_customer_idx on public.orders (customer_id, created_at desc);

-- ORDER ITEMS
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  qty int not null check (qty > 0),
  price_at_order numeric(10,2) not null
);

create index order_items_order_idx on public.order_items (order_id);
