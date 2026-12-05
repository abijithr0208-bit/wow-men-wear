import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { SEED_CONTENT, SEED_PRODUCTS } from './seedData.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');
const LOCAL_DATA_DIR = path.join(__dirname, 'data');
export const UPLOAD_DIR = path.join(ROOT_DIR, 'public', 'uploads');

// Load .env in local Node execution without overriding platform env vars (Vercel / Render / etc.)
export function loadEnv() {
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

// Password hashing via built-in scrypt
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const isSupabaseDbEnabled = Boolean(
  SUPABASE_URL &&
    SUPABASE_SERVICE_KEY &&
    !SUPABASE_URL.includes('your-project-id') &&
    !SUPABASE_SERVICE_KEY.includes('your-')
);

const supabaseAdmin = isSupabaseDbEnabled
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const isServerlessEphemeral = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DB_PATH = isServerlessEphemeral
  ? path.join(os.tmpdir(), 'wow-show-db.json')
  : path.join(LOCAL_DATA_DIR, 'db.json');

export function getDatabaseMode() {
  if (isSupabaseDbEnabled) return 'supabase';
  if (isServerlessEphemeral) return 'ephemeral-tmp';
  return 'local-file';
}

function getAdminSeedConfig() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  return { email, password };
}

// ---------- File-based Store (Local Dev / Ephemeral Fallback) ----------
function readFileDb() {
  const now = new Date().toISOString();
  const { email: adminEmail, password: adminPassword } = getAdminSeedConfig();

  if (!isServerlessEphemeral) {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }

  let db;
  if (!fs.existsSync(DB_PATH)) {
    db = {
      users: [],
      products: SEED_PRODUCTS.map((p) => ({ ...p, createdAt: now, updatedAt: now })),
      orders: [],
      content: { ...SEED_CONTENT },
      contactMessages: [],
    };
  } else {
    db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  }

  db.users = db.users || [];
  if (adminEmail && adminPassword) {
    const existingAdmin =
      db.users.find((u) => u.id === 'usr-admin-1') || db.users.find((u) => u.role === 'admin');
    if (!existingAdmin) {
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
    } else {
      existingAdmin.email = adminEmail;
      if (!verifyPassword(adminPassword, existingAdmin.passwordHash)) {
        existingAdmin.passwordHash = hashPassword(adminPassword);
      }
      existingAdmin.role = 'admin';
      existingAdmin.isActive = true;
    }
  }

  if (!db.content) db.content = { ...SEED_CONTENT };
  if (!db.products || db.products.length === 0) {
    db.products = SEED_PRODUCTS.map((p) => ({ ...p, createdAt: now, updatedAt: now }));
  }

  writeFileDb(db);
  return db;
}

function writeFileDb(db) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_PATH);
}

// ---------- Supabase PostgreSQL Mappers ----------
function mapProductFromRow(row) {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description ?? ''),
    price: Number(row.price),
    compareAtPrice: row.compare_at_price != null ? Number(row.compare_at_price) : null,
    category: String(row.category ?? 'Graphic T-Shirts'),
    collection: String(row.collection ?? 'Core Archive'),
    color: String(row.color ?? 'Black'),
    colorHex: String(row.color_hex ?? '#171717'),
    sizes: row.sizes ?? ['S', 'M', 'L', 'XL', 'XXL'],
    stockBySize: row.stock_by_size ?? { S: 10, M: 10, L: 10, XL: 10, XXL: 10 },
    imageUrl: String(row.image_url),
    modelImageUrl: row.model_image_url ? String(row.model_image_url) : null,
    secondaryImages: row.secondary_images ?? [String(row.image_url)],
    isNewArrival: Boolean(row.is_new_arrival),
    isFeaturedRail: row.is_featured_rail !== false,
    sortOrder: Number(row.sort_order ?? 0),
    collarOffset: Number(row.collar_offset ?? 8),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapProductToRow(p) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description ?? '',
    price: p.price,
    compare_at_price: p.compareAtPrice ?? null,
    category: p.category,
    collection: p.collection,
    color: p.color,
    color_hex: p.colorHex ?? '#171717',
    sizes: p.sizes ?? ['S', 'M', 'L', 'XL', 'XXL'],
    stock_by_size: p.stockBySize ?? {},
    image_url: p.imageUrl,
    model_image_url: p.modelImageUrl ?? null,
    secondary_images: p.secondaryImages ?? [],
    is_new_arrival: Boolean(p.isNewArrival),
    is_featured_rail: p.isFeaturedRail !== false,
    sort_order: Number(p.sortOrder ?? 0),
    collar_offset: Number(p.collarOffset ?? 8),
    updated_at: new Date().toISOString(),
  };
}

function mapUserFromRow(row) {
  return {
    id: String(row.id),
    fullName: String(row.full_name ?? ''),
    email: String(row.email).toLowerCase(),
    passwordHash: String(row.password_hash ?? ''),
    role: row.role === 'admin' ? 'admin' : 'user',
    phone: String(row.phone ?? ''),
    city: String(row.city ?? ''),
    country: String(row.country ?? 'India'),
    isActive: row.is_active !== false,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapOrderFromRow(row) {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: row.user_id ? String(row.user_id) : null,
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerPhone: String(row.customer_phone ?? ''),
    shippingAddress: String(row.shipping_address),
    city: String(row.city ?? ''),
    state: String(row.state ?? ''),
    postalCode: String(row.postal_code ?? ''),
    country: String(row.country ?? 'India'),
    items: row.items ?? [],
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shipping_fee ?? 0),
    total: Number(row.total),
    status: String(row.status ?? 'Pending'),
    paymentMethod: String(row.payment_method ?? 'UPI / QR Instant Pay'),
    notes: row.notes ? String(row.notes) : '',
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

let supabaseSeeded = false;
async function ensureSupabaseSeeded() {
  if (!supabaseAdmin || supabaseSeeded) return;
  const now = new Date().toISOString();
  const { email: adminEmail, password: adminPassword } = getAdminSeedConfig();

  // Seed admin user from server env if configured
  if (adminEmail && adminPassword) {
    const { data: existing } = await supabaseAdmin
      .from('app_users')
      .select('id, email, password_hash')
      .eq('email', adminEmail)
      .maybeSingle();

    if (!existing) {
      await supabaseAdmin.from('app_users').upsert({
        id: 'usr-admin-1',
        full_name: 'Wow Show Administrator',
        email: adminEmail,
        password_hash: hashPassword(adminPassword),
        role: 'admin',
        city: 'Bengaluru',
        country: 'India',
        is_active: true,
        created_at: now,
      });
    } else if (!verifyPassword(adminPassword, existing.password_hash)) {
      await supabaseAdmin
        .from('app_users')
        .update({ password_hash: hashPassword(adminPassword), role: 'admin', is_active: true })
        .eq('id', existing.id);
    }
  }

  // Seed 15 garments if empty
  const { count } = await supabaseAdmin
    .from('products')
    .select('id', { count: 'exact', head: true });
  if (count === 0) {
    await supabaseAdmin.from('products').insert(SEED_PRODUCTS.map((p) => ({ ...mapProductToRow(p), created_at: now })));
  }

  // Seed content if empty
  const { data: contentRow } = await supabaseAdmin
    .from('site_content')
    .select('id')
    .eq('id', 'default')
    .maybeSingle();
  if (!contentRow) {
    await supabaseAdmin.from('site_content').insert({ id: 'default', data: SEED_CONTENT, updated_at: now });
  }

  supabaseSeeded = true;
}

// ---------- Unified Store Interface ----------
export const store = {
  async listProducts() {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { data, error } = await supabaseAdmin
        .from('products')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) throw new Error(error.message);
      return (data || []).map(mapProductFromRow);
    }
    const db = readFileDb();
    return [...db.products].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  },

  async getProductBySlugOrId(slugOrId) {
    const products = await this.listProducts();
    return products.find((p) => p.slug === slugOrId || p.id === slugOrId) || null;
  },

  async createProduct(product) {
    const now = new Date().toISOString();
    const record = { ...product, id: product.id || `wow-${Date.now()}`, createdAt: now, updatedAt: now };
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { error } = await supabaseAdmin
        .from('products')
        .insert({ ...mapProductToRow(record), created_at: now });
      if (error) throw new Error(error.message);
      return { product: record, products: await this.listProducts() };
    }
    const db = readFileDb();
    db.products.unshift(record);
    writeFileDb(db);
    return { product: record, products: db.products };
  },

  async updateProduct(id, patch) {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const existing = await this.getProductBySlugOrId(id);
      if (!existing) return null;
      const merged = { ...existing, ...patch, id, updatedAt: new Date().toISOString() };
      const { error } = await supabaseAdmin
        .from('products')
        .update(mapProductToRow(merged))
        .eq('id', id);
      if (error) throw new Error(error.message);
      return { product: merged, products: await this.listProducts() };
    }
    const db = readFileDb();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    db.products[idx] = { ...db.products[idx], ...patch, id, updatedAt: new Date().toISOString() };
    writeFileDb(db);
    return { product: db.products[idx], products: db.products };
  },

  async deleteProduct(id) {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { error } = await supabaseAdmin.from('products').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return this.listProducts();
    }
    const db = readFileDb();
    db.products = db.products.filter((p) => p.id !== id);
    writeFileDb(db);
    return db.products;
  },

  async resetProducts() {
    const now = new Date().toISOString();
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      await supabaseAdmin.from('products').delete().neq('id', '');
      const { error } = await supabaseAdmin
        .from('products')
        .insert(SEED_PRODUCTS.map((p) => ({ ...mapProductToRow(p), created_at: now })));
      if (error) throw new Error(error.message);
      return this.listProducts();
    }
    const db = readFileDb();
    db.products = SEED_PRODUCTS.map((p) => ({ ...p, createdAt: now, updatedAt: now }));
    writeFileDb(db);
    return db.products;
  },

  async uploadImage(ext, buffer) {
    const filename = `garment-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    if (supabaseAdmin) {
      const filePath = `garments/${filename}`;
      const contentType = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      const { error } = await supabaseAdmin.storage
        .from('product-images')
        .upload(filePath, buffer, { contentType, upsert: false });
      if (error) throw new Error(error.message);
      const { data } = supabaseAdmin.storage.from('product-images').getPublicUrl(filePath);
      return data.publicUrl;
    }
    if (isServerlessEphemeral) {
      // Without Supabase Storage in serverless mode, preserve as clean data URI
      const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      return `data:${mime};base64,${buffer.toString('base64')}`;
    }
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
    return `/uploads/${filename}`;
  },

  async findUserByEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { data } = await supabaseAdmin
        .from('app_users')
        .select('*')
        .eq('email', clean)
        .maybeSingle();
      return data ? mapUserFromRow(data) : null;
    }
    const db = readFileDb();
    return db.users.find((u) => u.email.toLowerCase() === clean) || null;
  },

  async findUserById(id) {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { data } = await supabaseAdmin
        .from('app_users')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      return data ? mapUserFromRow(data) : null;
    }
    const db = readFileDb();
    return db.users.find((u) => u.id === id) || null;
  },

  async createUser(user) {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { error } = await supabaseAdmin.from('app_users').insert({
        id: user.id,
        full_name: user.fullName,
        email: user.email,
        password_hash: user.passwordHash,
        role: user.role,
        phone: user.phone || '',
        city: user.city || '',
        country: user.country || 'India',
        is_active: user.isActive !== false,
        created_at: user.createdAt,
      });
      if (error) throw new Error(error.message);
      return user;
    }
    const db = readFileDb();
    db.users.push(user);
    writeFileDb(db);
    return user;
  },

  async listUsers() {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { data, error } = await supabaseAdmin
        .from('app_users')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []).map(mapUserFromRow);
    }
    const db = readFileDb();
    return db.users;
  },

  async updateUser(id, patch) {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const updateObj = {};
      if (typeof patch.isActive === 'boolean') updateObj.is_active = patch.isActive;
      if (patch.fullName) updateObj.full_name = patch.fullName;
      if (patch.role) updateObj.role = patch.role;
      const { data, error } = await supabaseAdmin
        .from('app_users')
        .update(updateObj)
        .eq('id', id)
        .select()
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapUserFromRow(data) : null;
    }
    const db = readFileDb();
    const target = db.users.find((u) => u.id === id);
    if (!target) return null;
    if (typeof patch.isActive === 'boolean') target.isActive = patch.isActive;
    if (patch.fullName) target.fullName = patch.fullName;
    if (patch.role) target.role = patch.role;
    writeFileDb(db);
    return target;
  },

  async deleteUser(id) {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      await supabaseAdmin.from('app_users').delete().eq('id', id);
      return;
    }
    const db = readFileDb();
    db.users = db.users.filter((u) => u.id !== id);
    writeFileDb(db);
  },

  async listOrders() {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { data, error } = await supabaseAdmin
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []).map(mapOrderFromRow);
    }
    const db = readFileDb();
    return db.orders;
  },

  async createOrder(order, stockDeductions) {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { error } = await supabaseAdmin.from('orders').insert({
        id: order.id,
        order_number: order.orderNumber,
        user_id: order.userId,
        customer_name: order.customerName,
        customer_email: order.customerEmail,
        customer_phone: order.customerPhone,
        shipping_address: order.shippingAddress,
        city: order.city,
        state: order.state,
        postal_code: order.postalCode,
        country: order.country,
        items: order.items,
        subtotal: order.subtotal,
        shipping_fee: order.shippingFee,
        total: order.total,
        status: order.status,
        payment_method: order.paymentMethod,
        notes: order.notes || '',
        created_at: order.createdAt,
        updated_at: order.updatedAt,
      });
      if (error) throw new Error(error.message);
      for (const ded of stockDeductions) {
        await supabaseAdmin
          .from('products')
          .update({ stock_by_size: ded.stockBySize, updated_at: order.updatedAt })
          .eq('id', ded.productId);
      }
      return order;
    }
    const db = readFileDb();
    for (const ded of stockDeductions) {
      const p = db.products.find((item) => item.id === ded.productId);
      if (p) {
        p.stockBySize = ded.stockBySize;
        p.updatedAt = order.updatedAt;
      }
    }
    db.orders.unshift(order);
    writeFileDb(db);
    return order;
  },

  async updateOrderStatus(id, status) {
    const now = new Date().toISOString();
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { data, error } = await supabaseAdmin
        .from('orders')
        .update({ status, updated_at: now })
        .eq('id', id)
        .select()
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? { order: mapOrderFromRow(data), orders: await this.listOrders() } : null;
    }
    const db = readFileDb();
    const order = db.orders.find((o) => o.id === id);
    if (!order) return null;
    order.status = status;
    order.updatedAt = now;
    writeFileDb(db);
    return { order, orders: db.orders };
  },

  async getContent() {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { data } = await supabaseAdmin
        .from('site_content')
        .select('data')
        .eq('id', 'default')
        .maybeSingle();
      return { ...SEED_CONTENT, ...(data?.data || {}) };
    }
    const db = readFileDb();
    return { ...SEED_CONTENT, ...(db.content || {}) };
  },

  async updateContent(patch) {
    const current = await this.getContent();
    const next = { ...current, ...patch };
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      await supabaseAdmin
        .from('site_content')
        .upsert({ id: 'default', data: next, updated_at: new Date().toISOString() });
      return next;
    }
    const db = readFileDb();
    db.content = next;
    writeFileDb(db);
    return next;
  },

  async listContactMessages() {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      const { data } = await supabaseAdmin
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });
      return (data || []).map((r) => ({
        id: String(r.id),
        name: String(r.name),
        email: String(r.email),
        subject: String(r.subject),
        message: String(r.message),
        createdAt: String(r.created_at),
      }));
    }
    const db = readFileDb();
    return db.contactMessages || [];
  },

  async createContactMessage(msg) {
    if (supabaseAdmin) {
      await ensureSupabaseSeeded();
      await supabaseAdmin.from('contact_messages').insert({
        id: msg.id,
        name: msg.name,
        email: msg.email,
        subject: msg.subject,
        message: msg.message,
        created_at: msg.createdAt,
      });
      return msg;
    }
    const db = readFileDb();
    db.contactMessages.unshift(msg);
    writeFileDb(db);
    return msg;
  },
};
