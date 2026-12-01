-- WOW MEN'S WEAR — PostgreSQL + Supabase Schema
-- Run this SQL in your Supabase SQL Editor to provision tables, RLS policies, and Storage bucket.

create extension if not exists "pgcrypto";

-- 1. PRODUCTS TABLE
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

-- 2. CUSTOMERS TABLE
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text unique not null,
  phone text,
  city text,
  country text default 'India',
  total_orders integer not null default 0,
  total_spent numeric(10, 2) not null default 0,
  last_order_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3. ORDERS TABLE
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  customer_id uuid references public.customers(id) on delete set null,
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
  payment_method text not null default 'Card / UPI',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. CONTACT MESSAGES TABLE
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

-- Row Level Security
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.contact_messages enable row level security;

-- Public catalog read
create policy "Public can read products"
  on public.products for select
  using (true);

-- Authenticated admin full access to products
create policy "Authenticated admins manage products"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

-- Anyone can place an order / submit contact message
create policy "Public can create orders"
  on public.orders for insert
  with check (true);

create policy "Authenticated admins manage orders"
  on public.orders for all
  to authenticated
  using (true)
  with check (true);

create policy "Public can upsert customers on checkout"
  on public.customers for insert
  with check (true);

create policy "Authenticated admins manage customers"
  on public.customers for all
  to authenticated
  using (true)
  with check (true);

create policy "Public can submit contact messages"
  on public.contact_messages for insert
  with check (true);

create policy "Authenticated admins read contact messages"
  on public.contact_messages for select
  to authenticated
  using (true);

-- Storage bucket for uploaded product images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public can view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Authenticated users can upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images');

create policy "Authenticated users can delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images');
