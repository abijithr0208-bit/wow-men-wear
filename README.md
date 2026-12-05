# Wow Show — Dual-Portal 3D Fashion E-Commerce Platform

> **WEAR YOUR STYLE. OWN YOUR ATTITUDE.**

## Architecture: Two Separate Portals, Production Vercel + Supabase Ready
1. **User Website (`/`)**: Public luxury men's fashion storefront with Three.js 3D stage, Interactive Clothing Rail, **On Hangers / On Models** toggle, catalog filters, Product Details, Cart, Wishlist, Checkout, and Customer Login (`/login`, `/account` — `role: "user"`). Zero admin links or controls appear anywhere on the User Website.
2. **Admin Website (`/admin`, `/admin/login`)**: Restricted operations portal with server-verified `role: "admin"` authentication. Manage products, upload images, update prices/sizes/stock, view dashboard statistics, manage orders & users, and edit live storefront content.
3. **Vercel Serverless Backend (`api/index.mjs` + `server/app.mjs` + `server/store.mjs`)**: Supports both Vercel Serverless Functions (`/api/*` via `vercel.json`) and standalone Node (`server/index.mjs`), connected to **Supabase PostgreSQL + Supabase Storage** when `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured.

## Production Deployment on Vercel
1. **Provision Supabase Database**:
   - Create a project on Supabase and run [supabase/schema.sql](supabase/schema.sql) in the SQL Editor.
   - Copy your Project URL and `service_role` key.
2. **Configure Vercel Environment Variables** (`Project Settings → Environment Variables`):
   - `SUPABASE_URL` = your Supabase Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase Service Role key (server-only)
   - `JWT_SECRET` = long random hex secret (e.g. `openssl rand -hex 32`)
   - `ADMIN_EMAIL` = your administrator login email
   - `ADMIN_PASSWORD` = your strong administrator password
   - `VITE_API_URL` = leave blank when using the built-in Vercel `/api/*` functions (or set to your external HTTPS API URL if hosting the backend separately)
   - `CORS_ORIGIN` = your production `https://<your-domain>.vercel.app` URL (if using a separate backend origin)
3. **Deploy**:
   - Push to `main` (Vercel auto-deploys via `vercel.json`) or run `vercel --prod`.
   - Customer Website: `https://<your-domain>.vercel.app/`
   - Admin Login: `https://<your-domain>.vercel.app/admin/login`
   - Admin Dashboard: `https://<your-domain>.vercel.app/admin`

## Local Development
```bash
npm run dev:api   # Backend API on port 4000
npm run dev       # Vite Frontend on port 5173 (proxies /api to backend)
```
