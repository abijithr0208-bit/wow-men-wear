import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_CONTENT, SEED_PRODUCTS } from './seedData.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const UPLOAD_DIR = path.join(ROOT_DIR, 'public', 'uploads');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Load .env from project root without extra dependencies
function loadEnv() {
  const envFile = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envFile)) return;
  const lines = fs.readFileSync(envFile, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnv();

const PORT = Number(process.env.API_PORT || process.env.PORT || 4000);
const SECRET_PATH = path.join(DATA_DIR, '.jwt_secret');

function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (fs.existsSync(SECRET_PATH)) return fs.readFileSync(SECRET_PATH, 'utf8').trim();
  const generated = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_PATH, generated, 'utf8');
  return generated;
}

const JWT_SECRET = getJwtSecret();

// Password hashing via Node built-in scrypt
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

// HMAC-SHA256 JWT implementation
function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function signJwt(payload, expiresInSec = 60 * 60 * 24 * 7) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + expiresInSec })
  );
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyJwt(token) {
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

// Database load/save with atomic write
function initDb() {
  const now = new Date().toISOString();
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@wowshow.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'WowShow@Admin2026!';

  if (!fs.existsSync(DB_PATH)) {
    const initial = {
      users: [
        {
          id: 'usr-admin-1',
          fullName: 'Wow Show Administrator',
          email: adminEmail,
          passwordHash: hashPassword(adminPassword),
          role: 'admin',
          phone: '',
          city: 'Bengaluru',
          country: 'India',
          isActive: true,
          createdAt: now,
        },
      ],
      products: SEED_PRODUCTS.map((p) => ({ ...p, createdAt: now, updatedAt: now })),
      orders: [],
      content: { ...SEED_CONTENT },
      contactMessages: [],
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }

  const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  db.users = db.users || [];
  // Sync primary admin account with server .env credentials
  const primaryAdmin = db.users.find((u) => u.id === 'usr-admin-1') || db.users.find((u) => u.role === 'admin');
  if (!primaryAdmin) {
    db.users.unshift({
      id: 'usr-admin-1',
      fullName: 'Wow Show Administrator',
      email: adminEmail,
      passwordHash: hashPassword(adminPassword),
      role: 'admin',
      phone: '',
      city: 'Bengaluru',
      country: 'India',
      isActive: true,
      createdAt: now,
    });
    saveDb(db);
  } else {
    primaryAdmin.email = adminEmail;
    primaryAdmin.passwordHash = hashPassword(adminPassword);
    primaryAdmin.role = 'admin';
    primaryAdmin.isActive = true;
    saveDb(db);
  }
  if (!db.content) {
    db.content = { ...SEED_CONTENT };
    saveDb(db);
  }
  return db;
}

function saveDb(db) {
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_PATH);
}

let db = initDb();

// Helpers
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
    ...extraHeaders,
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 12 * 1024 * 1024) {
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

function setCookieHeader(name, value, pathScope = '/', maxAgeSec = 60 * 60 * 24 * 7) {
  return `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=${pathScope}; Max-Age=${maxAgeSec}`;
}

function clearCookieHeader(name, pathScope = '/') {
  return `${name}=; HttpOnly; SameSite=Lax; Path=${pathScope}; Max-Age=0`;
}

function authenticateUserFromRequest(req) {
  const cookies = parseCookies(req);
  const token = getBearerToken(req) || cookies.wow_user_token;
  const payload = verifyJwt(token);
  if (!payload) return null;
  const found = db.users.find((u) => u.id === payload.sub && u.isActive !== false);
  return found || null;
}

function authenticateAdminFromRequest(req) {
  const cookies = parseCookies(req);
  // Check admin cookie or Bearer token; also inspect user cookie to detect user-trying-admin
  const adminToken = getBearerToken(req) || cookies.wow_admin_token;
  if (adminToken) {
    const payload = verifyJwt(adminToken);
    if (!payload) return { status: 401, user: null };
    const found = db.users.find((u) => u.id === payload.sub && u.isActive !== false);
    if (!found || found.role !== 'admin' || payload.scope !== 'admin') {
      return { status: 403, user: null };
    }
    return { status: 200, user: found };
  }
  if (cookies.wow_user_token) {
    // A normal user session trying to hit an admin endpoint -> explicit 403 Forbidden
    return { status: 403, user: null };
  }
  return { status: 401, user: null };
}

function requireAdmin(req, res) {
  const auth = authenticateAdminFromRequest(req);
  if (auth.status !== 200 || !auth.user) {
    // Requirement: If a user tries to access an admin API, return HTTP 403 Forbidden
    sendJson(res, 403, { error: 'Forbidden: Administrator authentication required.' });
    return null;
  }
  return auth.user;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function serveStaticFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return false;
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';

    // Handle CORS for local cross-port calls if needed
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }
    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // ========================
    // PUBLIC STOREFRONT APIs
    // ========================
    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, service: 'wow-show-api' });
    }

    if (method === 'GET' && pathname === '/api/products') {
      const sorted = [...db.products].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      return sendJson(res, 200, { products: sorted });
    }

    if (method === 'GET' && pathname.startsWith('/api/products/')) {
      const slug = decodeURIComponent(pathname.slice('/api/products/'.length));
      const product = db.products.find((p) => p.slug === slug || p.id === slug);
      if (!product) return sendJson(res, 404, { error: 'Product not found' });
      return sendJson(res, 200, { product });
    }

    if (method === 'GET' && pathname === '/api/content') {
      return sendJson(res, 200, { content: db.content });
    }

    if (method === 'POST' && pathname === '/api/contact') {
      const body = await readJsonBody(req);
      if (!body.name || !body.email || !body.message) {
        return sendJson(res, 400, { error: 'Name, email, and message are required.' });
      }
      db.contactMessages.unshift({
        id: `msg-${Date.now()}`,
        name: String(body.name),
        email: String(body.email),
        subject: String(body.subject || 'General Inquiry'),
        message: String(body.message),
        createdAt: new Date().toISOString(),
      });
      saveDb(db);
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
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }
      // Strictly assign role: "user" (never trust client-supplied role)
      const newUser = {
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
      };
      db.users.push(newUser);
      saveDb(db);

      const token = signJwt({ sub: newUser.id, email: newUser.email, role: 'user', scope: 'user' });
      return sendJson(
        res,
        201,
        { user: sanitizeUser(newUser), token },
        { 'Set-Cookie': setCookieHeader('wow_user_token', token, '/') }
      );
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }
      if (user.isActive === false) {
        return sendJson(res, 403, { error: 'Account is disabled.' });
      }
      // Keep User Login and Admin Login strictly separate
      if (user.role === 'admin') {
        return sendJson(res, 403, { error: 'Please sign in with a customer account.' });
      }
      const token = signJwt({ sub: user.id, email: user.email, role: 'user', scope: 'user' });
      return sendJson(
        res,
        200,
        { user: sanitizeUser(user), token },
        { 'Set-Cookie': setCookieHeader('wow_user_token', token, '/') }
      );
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearCookieHeader('wow_user_token', '/') });
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
      const user = authenticateUserFromRequest(req);
      if (!user || user.role !== 'user') {
        return sendJson(res, 401, { error: 'Not signed in' });
      }
      return sendJson(res, 200, { user: sanitizeUser(user) });
    }

    if (method === 'GET' && pathname === '/api/user/orders') {
      const user = authenticateUserFromRequest(req);
      if (!user) return sendJson(res, 401, { error: 'Sign in required' });
      const userOrders = db.orders.filter(
        (o) => o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase()
      );
      return sendJson(res, 200, { orders: userOrders });
    }

    // Checkout order creation (public or authenticated customer)
    if (method === 'POST' && pathname === '/api/orders') {
      const body = await readJsonBody(req);
      const user = authenticateUserFromRequest(req);
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) {
        return sendJson(res, 400, { error: 'Order must contain at least one item.' });
      }
      if (!body.customerName || !body.customerEmail || !body.shippingAddress) {
        return sendJson(res, 400, { error: 'Customer name, email, and shipping address required.' });
      }

      const now = new Date().toISOString();
      let subtotal = 0;
      const verifiedItems = [];

      for (const item of items) {
        const product = db.products.find((p) => p.id === item.productId);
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
        // Deduct stock atomically
        product.stockBySize = product.stockBySize || {};
        product.stockBySize[size] = Math.max(0, (product.stockBySize[size] ?? 0) - qty);
        product.updatedAt = now;
      }

      const shippingFee = subtotal >= 1499 ? 0 : 99;
      const total = subtotal + shippingFee;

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
        total,
        status: 'Pending',
        paymentMethod: String(body.paymentMethod || 'UPI / QR Instant Pay'),
        notes: body.notes ? String(body.notes) : '',
        createdAt: now,
        updatedAt: now,
      };

      db.orders.unshift(order);
      saveDb(db);
      return sendJson(res, 201, { order });
    }

    // ========================
    // SEPARATE ADMIN AUTH APIs
    // ========================
    if (method === 'POST' && pathname === '/api/admin/auth/login') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const account = db.users.find((u) => u.email.toLowerCase() === email);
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
        { 'Set-Cookie': setCookieHeader('wow_admin_token', token, '/api/admin') }
      );
    }

    if (method === 'POST' && pathname === '/api/admin/auth/logout') {
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': clearCookieHeader('wow_admin_token', '/api/admin') }
      );
    }

    if (method === 'GET' && pathname === '/api/admin/auth/me') {
      const auth = authenticateAdminFromRequest(req);
      if (auth.status === 403) {
        return sendJson(res, 403, { error: 'Forbidden: Normal users cannot access admin portal.' });
      }
      if (auth.status !== 200 || !auth.user) {
        return sendJson(res, 401, { error: 'Admin authentication required.' });
      }
      return sendJson(res, 200, { admin: sanitizeUser(auth.user) });
    }

    // ========================
    // PROTECTED ADMIN APIs (requireAdmin -> HTTP 403 Forbidden for non-admins)
    // ========================
    if (pathname.startsWith('/api/admin/')) {
      const admin = requireAdmin(req, res);
      if (!admin) return;

      if (method === 'GET' && pathname === '/api/admin/stats') {
        const totalRevenue = db.orders.reduce(
          (sum, o) => sum + (o.status !== 'Cancelled' ? Number(o.total || 0) : 0),
          0
        );
        const lowStockProducts = db.products.filter((p) => {
          const totalStock = Object.values(p.stockBySize || {}).reduce((s, n) => s + Number(n || 0), 0);
          return totalStock < 15;
        }).length;
        const pendingOrders = db.orders.filter((o) => o.status === 'Pending').length;
        const normalUsers = db.users.filter((u) => u.role === 'user').length;

        return sendJson(res, 200, {
          stats: {
            totalProducts: db.products.length,
            lowStockProducts,
            totalOrders: db.orders.length,
            pendingOrders,
            totalRevenue,
            totalUsers: normalUsers,
            totalMessages: db.contactMessages.length,
          },
        });
      }

      if (method === 'GET' && pathname === '/api/admin/products') {
        return sendJson(res, 200, { products: db.products });
      }

      if (method === 'POST' && pathname === '/api/admin/products') {
        const body = await readJsonBody(req);
        const now = new Date().toISOString();
        const product = {
          ...body,
          id: body.id || `wow-${Date.now()}`,
          createdAt: now,
          updatedAt: now,
        };
        db.products.unshift(product);
        saveDb(db);
        return sendJson(res, 201, { product, products: db.products });
      }

      if (method === 'POST' && pathname === '/api/admin/products/reset') {
        const now = new Date().toISOString();
        db.products = SEED_PRODUCTS.map((p) => ({ ...p, createdAt: now, updatedAt: now }));
        saveDb(db);
        return sendJson(res, 200, { products: db.products });
      }

      if (method === 'PUT' && pathname.startsWith('/api/admin/products/')) {
        const id = decodeURIComponent(pathname.slice('/api/admin/products/'.length));
        const body = await readJsonBody(req);
        const idx = db.products.findIndex((p) => p.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Product not found' });
        db.products[idx] = { ...db.products[idx], ...body, id, updatedAt: new Date().toISOString() };
        saveDb(db);
        return sendJson(res, 200, { product: db.products[idx], products: db.products });
      }

      if (method === 'DELETE' && pathname.startsWith('/api/admin/products/')) {
        const id = decodeURIComponent(pathname.slice('/api/admin/products/'.length));
        db.products = db.products.filter((p) => p.id !== id);
        saveDb(db);
        return sendJson(res, 200, { products: db.products });
      }

      if (method === 'POST' && pathname === '/api/admin/upload') {
        const body = await readJsonBody(req, 15 * 1024 * 1024);
        const dataUrl = String(body.dataUrl || '');
        const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (!match) return sendJson(res, 400, { error: 'Valid base64 image required' });
        const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
        const filename = `garment-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
        fs.writeFileSync(path.join(UPLOAD_DIR, filename), Buffer.from(match[2], 'base64'));
        return sendJson(res, 201, { url: `/uploads/${filename}` });
      }

      if (method === 'GET' && pathname === '/api/admin/orders') {
        return sendJson(res, 200, { orders: db.orders });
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
        const order = db.orders.find((o) => o.id === id);
        if (!order) return sendJson(res, 404, { error: 'Order not found' });
        order.status = body.status;
        order.updatedAt = new Date().toISOString();
        saveDb(db);
        return sendJson(res, 200, { order, orders: db.orders });
      }

      if (method === 'GET' && pathname === '/api/admin/users') {
        // Combine registered users + guest checkout customers
        const registered = db.users.map((u) => {
          const userOrders = db.orders.filter(
            (o) => o.userId === u.id || o.customerEmail.toLowerCase() === u.email.toLowerCase()
          );
          return {
            ...sanitizeUser(u),
            totalOrders: userOrders.length,
            totalSpent: userOrders.reduce((s, o) => s + (o.status !== 'Cancelled' ? o.total : 0), 0),
          };
        });
        return sendJson(res, 200, { users: registered });
      }

      if (method === 'PATCH' && pathname.startsWith('/api/admin/users/')) {
        const id = decodeURIComponent(pathname.slice('/api/admin/users/'.length));
        const body = await readJsonBody(req);
        const target = db.users.find((u) => u.id === id);
        if (!target) return sendJson(res, 404, { error: 'User not found' });
        if (target.id === admin.id && body.isActive === false) {
          return sendJson(res, 400, { error: 'Cannot disable your own admin session.' });
        }
        if (typeof body.isActive === 'boolean') target.isActive = body.isActive;
        if (body.fullName) target.fullName = String(body.fullName);
        if (body.role === 'user' || body.role === 'admin') target.role = body.role;
        saveDb(db);
        return sendJson(res, 200, { user: sanitizeUser(target) });
      }

      if (method === 'DELETE' && pathname.startsWith('/api/admin/users/')) {
        const id = decodeURIComponent(pathname.slice('/api/admin/users/'.length));
        if (id === admin.id) {
          return sendJson(res, 400, { error: 'Cannot delete the active admin account.' });
        }
        db.users = db.users.filter((u) => u.id !== id);
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      if (method === 'GET' && pathname === '/api/admin/content') {
        return sendJson(res, 200, { content: db.content, messages: db.contactMessages });
      }

      if (method === 'PUT' && pathname === '/api/admin/content') {
        const body = await readJsonBody(req);
        db.content = { ...db.content, ...body };
        saveDb(db);
        return sendJson(res, 200, { content: db.content });
      }

      return sendJson(res, 404, { error: 'Admin endpoint not found' });
    }

    // Reject unknown /api routes cleanly
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API endpoint not found' });
    }

    // Serve uploaded files even in production
    if (pathname.startsWith('/uploads/')) {
      const target = path.join(ROOT_DIR, 'public', pathname);
      if (target.startsWith(UPLOAD_DIR) && serveStaticFile(res, target)) return;
    }

    // Production SPA static serving for BOTH "/" (User Website) and "/admin" (Admin Website)
    if (fs.existsSync(DIST_DIR)) {
      const candidate = path.join(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
      if (candidate.startsWith(DIST_DIR) && serveStaticFile(res, candidate)) return;
      // Fallback to index.html for React Router ("/admin", "/shop", etc.)
      if (serveStaticFile(res, path.join(DIST_DIR, 'index.html'))) return;
    }

    sendJson(res, 200, { ok: true, message: 'Wow Show API running. Run Vite dev server on :5173 or build dist/.' });
  } catch (err) {
    console.error('[Wow Show API Error]', err);
    sendJson(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Wow Show Backend API listening on http://127.0.0.1:${PORT}`);
});
