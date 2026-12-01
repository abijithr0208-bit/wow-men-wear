# WOW MEN'S WEAR — Premium 3D Fashion E-Commerce Storefront

> **WEAR YOUR STYLE. OWN YOUR ATTITUDE.**

## Overview
A responsive React + TypeScript + Vite + Tailwind CSS + Framer Motion + Three.js (`@react-three/fiber`) + Supabase storefront featuring:
- **Hero 3D Studio Stage** powered by Three.js / React Three Fiber
- **Interactive Horizontal Clothing Rail** with auto-gliding garments on wooden/steel hangers, hanging paper price tags, 3D hover rotation, and drag/arrow controls
- **On Hangers / On Models Toggle** displaying the 15 authentic extracted garment photographs from the uploaded 10-page PDF without modifying prints or garment silhouettes
- **Full E-Commerce Flows**: Category, Price, Size (`S–XXL`), Color, and New Arrivals filters, Quick View, Wishlist, Slide-out Cart Drawer, Product Details Page, Checkout, and Order Confirmation
- **Admin Dashboard (`/admin`)**: Product CRUD, image upload (Supabase Storage / local fallback), size & stock management, order status updates, and customer management

## Quick Start
```bash
npm install
npm run dev
```

## Supabase Setup
1. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Run `supabase/schema.sql` inside your Supabase SQL Editor to create the `products`, `orders`, `customers`, and `contact_messages` tables, RLS policies, and `product-images` storage bucket.
3. Without `.env` configured, the storefront runs seamlessly using persistent LocalStorage seeded with all 15 extracted PDF garments (Demo admin login: `admin@wowmenswear.com` / `wow2026`).
