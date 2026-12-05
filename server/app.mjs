import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  getDatabaseMode,
  hashPassword,
  loadEnv,
  ROOT_DIR,
  store,
  UPLOAD_DIR,
  verifyPassword,
} from './store.mjs';

loadEnv();

const LOCAL_DATA_DIR = path.join(ROOT_DIR, 'server', 'data');
const SECRET_PATH = path.join(LOCAL_DATA_DIR, '.jwt_secret');

function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!process.env.VERCEL && fs.existsSync(SECRET_PATH)) {
    return fs.readFileSync(SECRET_PATH, 'utf8').trim();
  }
  if (!process.env.VERCEL) {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    const generated = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(SECRET_PATH, generated, 'utf8');
    return generated;
  }
  // Deterministic fallback only if JWT_SECRET was forgotten in Vercel env; strongly recommend setting JWT_SECRET
  return crypto
    .createHash('sha256')
    .update(process.env.VERCEL_URL || process.env.ADMIN_PASSWORD || 'wow-show-fallback')
    .digest('hex');
}

const JWT_SECRET = getJwtSecret();

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

export function signJwt(payload, expiresInSec = 60 * 60 * 24 * 7) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + expiresInSec,
    })
  );
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifyJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (parsed.exp && parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const map = {};
  for (const pair of raw.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    map[k] = decodeURIComponent(v);
  }
  return map;
}

function getBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return null;
}

function isHttpsRequest(req) {
  return (
    req.headers['x-forwarded-proto'] === 'https' ||
    Boolean(process.env.VERCEL) ||
    process.env.NODE_ENV === 'production'
  );
}

function setCookieHeader(req, name, value, pathScope = '/', maxAgeSec = 60 * 60 * 24 * 7) {
  const secure = isHttpsRequest(req);
  const sameSite = secure && process.env.CROSS_ORIGIN_AUTH === 'true' ? 'None' : 'Lax';
  return `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=${sameSite}; Path=${pathScope}; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
}

function clearCookieHeader(req, name, pathScope = '/') {
  const secure = isHttpsRequest(req);
  const sameSite = secure && process.env.CROSS_ORIGIN_AUTH === 'true' ? 'None' : 'Lax';
  return `${name}=; HttpOnly; SameSite=${sameSite}; Path=${pathScope}; Max-Age=0${secure ? '; Secure' : ''}`;
}

function sanitizeUser(u) {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    phone: u.phone || '',
    city: u.city || '',
    country: u.country || 'India',
    isActive: u.isActive !== false,
    createdAt: u.createdAt,
  };
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    ...extraHeaders,
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 12 * 1024 * 1024) {
  // Vercel Node runtime may already parse req.body before invoking the handler
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
    if (typeof req.body === 'string') return req.body ? JSON.parse(req.body) : {};
    if (Buffer.isBuffer(req.body)) {
      const str = req.body.toString('utf8');
      return str ? JSON.parse(str) : {};
    }
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function authenticateUserFromRequest(req) {
  const cookies = parseCookies(req);
  const token = getBearerToken(req) || cookies.wow_user_token;
  const payload = verifyJwt(token);
  if (!payload || payload.scope !== 'user') return null;
  const found = await store.findUserById(payload.sub);
  if (!found || found.isActive === false || found.role !== 'user') return null;
  return found;
}

async function authenticateAdminFromRequest(req) {
  const cookies = parseCookies(req);
  const adminToken = getBearerToken(req) || cookies.wow_admin_token;
  if (adminToken) {
    const payload = verifyJwt(adminToken);
    if (!payload) return { status: 401, user: null };
    const found = await store.findUserById(payload.sub);
    if (!found || found.isActive === false || found.role !== 'admin' || payload.scope !== 'admin') {
      return { status: 403, user: null };
    }
    return { status: 200, user: found };
  }
  if (cookies.wow_user_token) {
    return { status: 403, user: null };
  }
  return { status: 401, user: null };
}

async function requireAdmin(req, res) {
  const auth = await authenticateAdminFromRequest(req);
  if (auth.status !== 200 || !auth.user) {
    sendJson(res, 403, { error: 'Forbidden: Administrator authentication required.' });
    return null;
  }
  return auth.user;
}

function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return;
  const allowed = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowed.length === 0 || allowed.includes(origin) || allowed.includes('*')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  }
}

export async function handleApiRequest(req, res) {
  try {
    applyCors(req, res);

    const host = req.headers.host || 'wowshow.app';
    const url = new URL(req.url || '/', `https://${host}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';

    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // ========================
    // PUBLIC STOREFRONT APIs
    // ========================
    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        service: 'wow-show-api',
        database: getDatabaseMode(),
        adminConfigured: Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD),
      });
    }

    if (method === 'GET' && pathname === '/api/products') {
      const products = await store.listProducts();
      return sendJson(res, 200, { products });
    }

    if (method === 'GET' && pathname.startsWith('/api/products/')) {
      const slug = decodeURIComponent(pathname.slice('/api/products/'.length));
      const product = await store.getProductBySlugOrId(slug);
      if (!product) return sendJson(res, 404, { error: 'Product not found' });
      return sendJson(res, 200, { product });
    }

    if (method === 'GET' && pathname === '/api/content') {
      const content = await store.getContent();
      return sendJson(res, 200, { content });
    }

    if (method === 'POST' && pathname === '/api/contact') {
      const body = await readJsonBody(req);
      if (!body.name || !body.email || !body.message) {
        return sendJson(res, 400, { error: 'Name, email, and message are required.' });
      }
      await store.createContactMessage({
        id: `msg-${Date.now()}`,
        name: String(body.name),
        email: String(body.email),
        subject: String(body.subject || 'General Inquiry'),
        message: String(body.message),
        createdAt: new Date().toISOString(),
      });
      return sendJson(res, 201, { ok: true });
    }

    // ========================
    // SEPARATE USER AUTH APIs (role: "user")
    // ========================
    if (method === 'POST' && pathname === '/api/auth/register') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const fullName = String(body.fullName || '').trim();
      const password = String(body.password || '');
      if (!email || !fullName || password.length < 6) {
        return sendJson(res, 400, { error: 'Full name, valid email, and password (6+ chars) required.' });
      }
      const existing = await store.findUserByEmail(email);
      if (existing) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }
      const newUser = await store.createUser({
        id: `usr-${Date.now()}`,
        fullName,
        email,
        passwordHash: hashPassword(password),
        role: 'user',
        phone: String(body.phone || ''),
        city: String(body.city || ''),
        country: String(body.country || 'India'),
        isActive: true,
        createdAt: new Date().toISOString(),
      });

      const token = signJwt({ sub: newUser.id, email: newUser.email, role: 'user', scope: 'user' });
      return sendJson(
        res,
        201,
        { user: sanitizeUser(newUser), token },
        { 'Set-Cookie': setCookieHeader(req, 'wow_user_token', token, '/') }
      );
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const user = await store.findUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }
      if (user.isActive === false) {
        return sendJson(res, 403, { error: 'Account is disabled.' });
      }
      if (user.role === 'admin') {
        return sendJson(res, 403, { error: 'Please sign in with a customer account.' });
      }
      const token = signJwt({ sub: user.id, email: user.email, role: 'user', scope: 'user' });
      return sendJson(
        res,
        200,
        { user: sanitizeUser(user), token },
        { 'Set-Cookie': setCookieHeader(req, 'wow_user_token', token, '/') }
      );
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': clearCookieHeader(req, 'wow_user_token', '/') }
      );
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
      const user = await authenticateUserFromRequest(req);
      if (!user) return sendJson(res, 401, { error: 'Not signed in' });
      return sendJson(res, 200, { user: sanitizeUser(user) });
    }

    if (method === 'GET' && pathname === '/api/user/orders') {
      const user = await authenticateUserFromRequest(req);
      if (!user) return sendJson(res, 401, { error: 'Sign in required' });
      const allOrders = await store.listOrders();
      const userOrders = allOrders.filter(
        (o) => o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase()
      );
      return sendJson(res, 200, { orders: userOrders });
    }

    if (method === 'POST' && pathname === '/api/orders') {
      const body = await readJsonBody(req);
      const user = await authenticateUserFromRequest(req);
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) {
        return sendJson(res, 400, { error: 'Order must contain at least one item.' });
      }
      if (!body.customerName || !body.customerEmail || !body.shippingAddress) {
        return sendJson(res, 400, { error: 'Customer name, email, and shipping address required.' });
      }

      const now = new Date().toISOString();
      const products = await store.listProducts();
      let subtotal = 0;
      const verifiedItems = [];
      const stockDeductions = [];

      for (const item of items) {
        const product = products.find((p) => p.id === item.productId);
        if (!product) {
          return sendJson(res, 400, { error: `Product not found: ${item.productId}` });
        }
        const qty = Math.max(1, Number(item.quantity || 1));
        const size = String(item.size || 'L');
        subtotal += product.price * qty;
        verifiedItems.push({
          productId: product.id,
          name: product.name,
          size,
          quantity: qty,
          price: product.price,
          imageUrl: product.imageUrl,
        });
        const nextStock = { ...(product.stockBySize || {}) };
        nextStock[size] = Math.max(0, (nextStock[size] ?? 0) - qty);
        stockDeductions.push({ productId: product.id, stockBySize: nextStock });
      }

      const shippingFee = subtotal >= 1499 ? 0 : 99;
      const order = {
        id: `ord-${Date.now()}`,
        orderNumber: `WOW-${Math.floor(100000 + Math.random() * 900000)}`,
        userId: user ? user.id : null,
        customerName: String(body.customerName),
        customerEmail: String(body.customerEmail).trim().toLowerCase(),
        customerPhone: String(body.customerPhone || ''),
        shippingAddress: String(body.shippingAddress),
        city: String(body.city || ''),
        state: String(body.state || ''),
        postalCode: String(body.postalCode || ''),
        country: String(body.country || 'India'),
        items: verifiedItems,
        subtotal,
        shippingFee,
        total: subtotal + shippingFee,
        status: 'Pending',
        paymentMethod: String(body.paymentMethod || 'UPI / QR Instant Pay'),
        notes: body.notes ? String(body.notes) : '',
        createdAt: now,
        updatedAt: now,
      };

      await store.createOrder(order, stockDeductions);
      return sendJson(res, 201, { order });
    }

    // ========================
    // SEPARATE ADMIN AUTH APIs
    // ========================
    if (method === 'POST' && pathname === '/api/admin/auth/login') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
        // Still allow existing DB admin accounts if seeded; only error if no account exists
        const existingAdminCheck = await store.findUserByEmail(email);
        if (!existingAdminCheck) {
          return sendJson(res, 503, {
            error: 'Admin credentials are not configured on the server environment.',
          });
        }
      }

      const account = await store.findUserByEmail(email);
      if (!account || !verifyPassword(password, account.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid administrator credentials.' });
      }
      if (account.role !== 'admin') {
        return sendJson(res, 403, { error: 'Forbidden: Only authorized admins can log in here.' });
      }
      if (account.isActive === false) {
        return sendJson(res, 403, { error: 'Administrator account disabled.' });
      }

      const token = signJwt({
        sub: account.id,
        email: account.email,
        role: 'admin',
        scope: 'admin',
      });

      return sendJson(
        res,
        200,
        { admin: sanitizeUser(account), token },
        { 'Set-Cookie': setCookieHeader(req, 'wow_admin_token', token, '/api/admin') }
      );
    }

    if (method === 'POST' && pathname === '/api/admin/auth/logout') {
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': clearCookieHeader(req, 'wow_admin_token', '/api/admin') }
      );
    }

    if (method === 'GET' && pathname === '/api/admin/auth/me') {
      const auth = await authenticateAdminFromRequest(req);
      if (auth.status === 403) {
        return sendJson(res, 403, { error: 'Forbidden: Normal users cannot access admin portal.' });
      }
      if (auth.status !== 200 || !auth.user) {
        return sendJson(res, 401, { error: 'Admin authentication required.' });
      }
      return sendJson(res, 200, { admin: sanitizeUser(auth.user) });
    }

    // ========================
    // PROTECTED ADMIN APIs (requireAdmin -> HTTP 403 Forbidden)
    // ========================
    if (pathname.startsWith('/api/admin/')) {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      if (method === 'GET' && pathname === '/api/admin/stats') {
        const [products, orders, users, messages] = await Promise.all([
          store.listProducts(),
          store.listOrders(),
          store.listUsers(),
          store.listContactMessages(),
        ]);
        const totalRevenue = orders.reduce(
          (sum, o) => sum + (o.status !== 'Cancelled' ? Number(o.total || 0) : 0),
          0
        );
        const lowStockProducts = products.filter((p) => {
          const totalStock = Object.values(p.stockBySize || {}).reduce(
            (s, n) => s + Number(n || 0),
            0
          );
          return totalStock < 15;
        }).length;

        return sendJson(res, 200, {
          stats: {
            totalProducts: products.length,
            lowStockProducts,
            totalOrders: orders.length,
            pendingOrders: orders.filter((o) => o.status === 'Pending').length,
            totalRevenue,
            totalUsers: users.filter((u) => u.role === 'user').length,
            totalMessages: messages.length,
          },
        });
      }

      if (method === 'GET' && pathname === '/api/admin/products') {
        return sendJson(res, 200, { products: await store.listProducts() });
      }

      if (method === 'POST' && pathname === '/api/admin/products') {
        const body = await readJsonBody(req);
        const result = await store.createProduct(body);
        return sendJson(res, 201, result);
      }

      if (method === 'POST' && pathname === '/api/admin/products/reset') {
        return sendJson(res, 200, { products: await store.resetProducts() });
      }

      if (method === 'PUT' && pathname.startsWith('/api/admin/products/')) {
        const id = decodeURIComponent(pathname.slice('/api/admin/products/'.length));
        const body = await readJsonBody(req);
        const result = await store.updateProduct(id, body);
        if (!result) return sendJson(res, 404, { error: 'Product not found' });
        return sendJson(res, 200, result);
      }

      if (method === 'DELETE' && pathname.startsWith('/api/admin/products/')) {
        const id = decodeURIComponent(pathname.slice('/api/admin/products/'.length));
        return sendJson(res, 200, { products: await store.deleteProduct(id) });
      }

      if (method === 'POST' && pathname === '/api/admin/upload') {
        const body = await readJsonBody(req, 15 * 1024 * 1024);
        const dataUrl = String(body.dataUrl || '');
        const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (!match) return sendJson(res, 400, { error: 'Valid base64 image required' });
        const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
        const urlOut = await store.uploadImage(ext, Buffer.from(match[2], 'base64'));
        return sendJson(res, 201, { url: urlOut });
      }

      if (method === 'GET' && pathname === '/api/admin/orders') {
        return sendJson(res, 200, { orders: await store.listOrders() });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/admin/orders/') && pathname.endsWith('/status')) {
        const id = decodeURIComponent(
          pathname.slice('/api/admin/orders/'.length, -'/status'.length)
        );
        const body = await readJsonBody(req);
        const allowed = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
        if (!allowed.includes(body.status)) {
          return sendJson(res, 400, { error: 'Invalid order status' });
        }
        const result = await store.updateOrderStatus(id, body.status);
        if (!result) return sendJson(res, 404, { error: 'Order not found' });
        return sendJson(res, 200, result);
      }

      if (method === 'GET' && pathname === '/api/admin/users') {
        const [users, orders] = await Promise.all([store.listUsers(), store.listOrders()]);
        const enriched = users.map((u) => {
          const userOrders = orders.filter(
            (o) => o.userId === u.id || o.customerEmail.toLowerCase() === u.email.toLowerCase()
          );
          return {
            ...sanitizeUser(u),
            totalOrders: userOrders.length,
            totalSpent: userOrders.reduce(
              (s, o) => s + (o.status !== 'Cancelled' ? Number(o.total || 0) : 0),
              0
            ),
          };
        });
        return sendJson(res, 200, { users: enriched });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/admin/users/')) {
        const id = decodeURIComponent(pathname.slice('/api/admin/users/'.length));
        const body = await readJsonBody(req);
        if (id === admin.id && body.isActive === false) {
          return sendJson(res, 400, { error: 'Cannot disable your own admin session.' });
        }
        const updated = await store.updateUser(id, body);
        if (!updated) return sendJson(res, 404, { error: 'User not found' });
        return sendJson(res, 200, { user: sanitizeUser(updated) });
      }

      if (method === 'DELETE' && pathname.startsWith('/api/admin/users/')) {
        const id = decodeURIComponent(pathname.slice('/api/admin/users/'.length));
        if (id === admin.id) {
          return sendJson(res, 400, { error: 'Cannot delete the active admin account.' });
        }
        await store.deleteUser(id);
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/admin/content') {
        const [content, messages] = await Promise.all([
          store.getContent(),
          store.listContactMessages(),
        ]);
        return sendJson(res, 200, { content, messages });
      }

      if (method === 'PUT' && pathname === '/api/admin/content') {
        const body = await readJsonBody(req);
        const content = await store.updateContent(body);
        return sendJson(res, 200, { content });
      }

      return sendJson(res, 404, { error: 'Admin endpoint not found' });
    }

    return sendJson(res, 404, { error: 'API endpoint not found' });
  } catch (err) {
    console.error('[Wow Show API Error]', err);
    return sendJson(res, 500, { error: 'Internal server error' });
  }
}

export { UPLOAD_DIR };
