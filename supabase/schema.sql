-- Wow Show — PostgreSQL + Supabase Schema with Role-Based Access Control ('user' | 'admin')
-- Run this SQL in your Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. USER PROFILES & ROLES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text unique not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  phone text default '',
  city text default '',
  country text default 'India',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Helper function to check admin role strictly on backend
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active = true
  );
$$;

-- Automatically create 'user' profile on sign up (never 'admin' from client)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 2. PRODUCTS TABLE
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  compare_at_price numeric(10, 2),
  category text not null default 'Graphic T-Shirts',
  collection text not null default 'Core Archive',
  color text not null default 'Black',
  color_hex text not null default '#171717',
  sizes text[] not null default array['S', 'M', 'L', 'XL', 'XXL'],
  stock_by_size jsonb not null default '{"S": 10, "M": 15, "L": 15, "XL": 10, "XXL": 8}'::jsonb,
  image_url text not null,
  model_image_url text,
  secondary_images text[] not null default '{}',
  is_new_arrival boolean not null default false,
  is_featured_rail boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. SITE CONTENT TABLE (editable from Admin Dashboard)
create table if not exists public.site_content (
  id text primary key default 'default',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 4. ORDERS TABLE
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address text not null,
  city text not null,
  state text not null,
  postal_code text not null,
  country text not null default 'India',
  items jsonb not null,
  subtotal numeric(10, 2) not null,
  shipping_fee numeric(10, 2) not null default 0,
  total numeric(10, 2) not null,
  status text not null default 'Pending' check (status in ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  payment_method text not null default 'UPI / QR Instant Pay',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. CONTACT MESSAGES TABLE
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Updated_at trigger
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_products_updated_at on public.products;
create trigger set_products_updated_at
  before update on public.products
  for each row execute function public.handle_updated_at();

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

-- Strict Row Level Security (only role = 'admin' can access admin data)
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.site_content enable row level security;
alter table public.orders enable row level security;
alter table public.contact_messages enable row level security;

-- Profiles: users read/update own profile (cannot change role); admins manage all
create policy "Users read own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Admins manage all profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- Products: public read, admin-only write
create policy "Public can read products"
  on public.products for select
  using (true);

create policy "Only admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- Site Content: public read, admin-only write
create policy "Public can read site content"
  on public.site_content for select
  using (true);

create policy "Only admins update site content"
  on public.site_content for all
  using (public.is_admin())
  with check (public.is_admin());

-- Orders: users create orders & read own orders; admins manage all orders
create policy "Anyone can place an order"
  on public.orders for insert
  with check (true);

create policy "Users read own orders or admin reads all"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Only admins update or delete orders"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins delete orders"
  on public.orders for delete
  using (public.is_admin());

-- Contact messages: public insert, admin-only read
create policy "Public can submit contact messages"
  on public.contact_messages for insert
  with check (true);

create policy "Only admins read contact messages"
  on public.contact_messages for select
  using (public.is_admin());

-- Storage bucket for uploaded product images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public can view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Only admins upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());

create policy "Only admins delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());
