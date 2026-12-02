# Wow Show — Dual-Portal 3D Fashion E-Commerce Platform

> **WEAR YOUR STYLE. OWN YOUR ATTITUDE.**

## Architecture: Two Separate Portals, One Backend
1. **User Website (`/`)**: Public luxury men's fashion storefront with Three.js 3D stage, Interactive Clothing Rail, **On Hangers / On Models** toggle, catalog filters, Product Details, Cart, Wishlist, Checkout, and Customer Login (`/login`, `/account` — `role: "user"`). Contains zero admin links or controls.
2. **Admin Website (`/admin`)**: Separate restricted operations portal (`/admin/login` → `/admin`) with server-verified `role: "admin"` authentication. Manage products, upload images, update prices/sizes/stock, view dashboard statistics, manage orders & users, and edit live storefront content.
3. **Backend API (`server/index.mjs`)**: Node.js HTTP server with `scrypt` password hashing, HMAC-SHA256 `HttpOnly` scoped cookies (`wow_user_token` and `wow_admin_token`), and strict RBAC enforcing **HTTP 403 Forbidden** whenever non-admins attempt to access `/api/admin/*` endpoints.

## Local Development
Start both the Backend API and Vite Frontend:
```bash
npm run dev:api   # Backend API on http://127.0.0.1:4000
npm run dev       # Vite Frontend on http://localhost:5173 (proxies /api to :4000)
```

## Production Deployment
```bash
npm run build
npm run start     # Serves both "/" and "/admin" plus "/api/*" from a single origin
```

Configure server credentials in `.env` (see `.env.example`; never expose `ADMIN_*` or `JWT_SECRET` in `VITE_*` variables).
