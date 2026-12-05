-- Wow Show — Production PostgreSQL + Supabase Schema
-- Run this SQL in your Supabase SQL Editor before deploying to Vercel.

create extension if not exists "pgcrypto";

-- 1. APPLICATION USERS & ROLES ('user' | 'admin')
create table if not exists public.app_users (
  id text primary key,
  full_name text not null default '',
  email text unique not null,
  password_hash text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  phone text default '',
  city text default '',
  country text default 'India',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. PRODUCTS TABLE
create table if not exists public.products (
  id text primary key,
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
  collar_offset integer not null default 8,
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
  id text primary key,
  order_number text unique not null,
  user_id text references public.app_users(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  shipping_address text not null,
  city text not null default '',
  state text not null default '',
  postal_code text not null default '',
  country text not null default 'India',
  items jsonb not null,
  subtotal numeric(10, 2) not null,
  shipping_fee numeric(10, 2) not null default 0,
  total numeric(10, 2) not null,
  status text not null default 'Pending' check (status in ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  payment_method text not null default 'UPI / QR Instant Pay',
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. CONTACT MESSAGES TABLE
create table if not exists public.contact_messages (
  id text primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (only server using SUPABASE_SERVICE_ROLE_KEY accesses tables directly;
-- public anon client cannot read/write app_users, orders, or mutate products)
alter table public.app_users enable row level security;
alter table public.products enable row level security;
alter table public.site_content enable row level security;
alter table public.orders enable row level security;
alter table public.contact_messages enable row level security;

create policy "Public read products"
  on public.products for select
  using (true);

create policy "Public read site_content"
  on public.site_content for select
  using (true);

-- Storage bucket for uploaded product images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');
