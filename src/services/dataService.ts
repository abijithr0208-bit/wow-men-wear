import { INITIAL_PRODUCTS } from '../data/initialProducts';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Customer, Order, OrderStatus, Product } from '../types';

const STORAGE_KEYS = {
  products: 'wow_mens_wear_products_v1',
  orders: 'wow_mens_wear_orders_v1',
  customers: 'wow_mens_wear_customers_v1',
};

function mapRowToProduct(row: Record<string, unknown>): Product {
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
    sizes: (row.sizes as Product['sizes']) ?? ['S', 'M', 'L', 'XL', 'XXL'],
    stockBySize: (row.stock_by_size as Product['stockBySize']) ?? { S: 10, M: 10, L: 10, XL: 10, XXL: 10 },
    imageUrl: String(row.image_url),
    modelImageUrl: row.model_image_url ? String(row.model_image_url) : null,
    secondaryImages: (row.secondary_images as string[]) ?? [String(row.image_url)],
    isNewArrival: Boolean(row.is_new_arrival),
    isFeaturedRail: row.is_featured_rail !== false,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapProductToRow(product: Partial<Product>) {
  return {
    slug: product.slug,
    name: product.name,
    description: product.description,
    price: product.price,
    compare_at_price: product.compareAtPrice ?? null,
    category: product.category,
    collection: product.collection,
    color: product.color,
    sizes: product.sizes,
    stock_by_size: product.stockBySize,
    image_url: product.imageUrl,
    model_image_url: product.modelImageUrl ?? null,
    secondary_images: product.secondaryImages ?? (product.imageUrl ? [product.imageUrl] : []),
    is_new_arrival: product.isNewArrival ?? false,
    is_featured_rail: product.isFeaturedRail ?? true,
    sort_order: product.sortOrder ?? 0,
  };
}

export async function fetchProducts(): Promise<Product[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map(mapRowToProduct);
    }
  }

  const cached = localStorage.getItem(STORAGE_KEYS.products);
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as Product[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // fall through to seed
    }
  }
  localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(INITIAL_PRODUCTS));
  return INITIAL_PRODUCTS;
}

export async function saveProduct(product: Product, isNew: boolean): Promise<Product[]> {
  if (isSupabaseConfigured && supabase) {
    if (isNew) {
      await supabase.from('products').insert(mapProductToRow(product));
    } else {
      await supabase.from('products').update(mapProductToRow(product)).eq('id', product.id);
    }
    return fetchProducts();
  }

  const current = await fetchProducts();
  const next = isNew
    ? [product, ...current]
    : current.map((item) => (item.id === product.id ? product : item));
  localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(next));
  return next;
}

export async function removeProduct(id: string): Promise<Product[]> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('products').delete().eq('id', id);
    return fetchProducts();
  }

  const current = await fetchProducts();
  const next = current.filter((item) => item.id !== id);
  localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(next));
  return next;
}

export async function uploadProductImage(file: File): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split('.').pop() || 'png';
    const filePath = `garments/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('product-images').upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (!error) {
      const { data } = supabase.storage.from('product-images').getPublicUrl(filePath);
      return data.publicUrl;
    }
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export async function fetchOrders(): Promise<Order[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map((row) => ({
        id: String(row.id),
        orderNumber: String(row.order_number),
        customerName: String(row.customer_name),
        customerEmail: String(row.customer_email),
        customerPhone: String(row.customer_phone),
        shippingAddress: String(row.shipping_address),
        city: String(row.city),
        state: String(row.state),
        postalCode: String(row.postal_code),
        country: String(row.country),
        items: (row.items as Order['items']) ?? [],
        subtotal: Number(row.subtotal),
        shippingFee: Number(row.shipping_fee),
        total: Number(row.total),
        status: (row.status as OrderStatus) ?? 'Pending',
        paymentMethod: String(row.payment_method ?? 'Card / UPI'),
        notes: row.notes ? String(row.notes) : undefined,
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      }));
    }
  }

  const cached = localStorage.getItem(STORAGE_KEYS.orders);
  if (cached) {
    try {
      return JSON.parse(cached) as Order[];
    } catch {
      return [];
    }
  }
  return [];
}

export async function createOrderRecord(order: Order): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('orders').insert({
      order_number: order.orderNumber,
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
      notes: order.notes ?? null,
    });
  }

  const orders = await fetchOrders();
  const nextOrders = [order, ...orders.filter((o) => o.id !== order.id)];
  localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(nextOrders));

  const customers = await fetchCustomers();
  const existing = customers.find((c) => c.email.toLowerCase() === order.customerEmail.toLowerCase());
  const nextCustomers: Customer[] = existing
    ? customers.map((c) =>
        c.id === existing.id
          ? {
              ...c,
              fullName: order.customerName,
              phone: order.customerPhone,
              city: order.city,
              country: order.country,
              totalOrders: c.totalOrders + 1,
              totalSpent: c.totalSpent + order.total,
              lastOrderAt: order.createdAt,
            }
          : c
      )
    : [
        {
          id: `cust-${Date.now()}`,
          fullName: order.customerName,
          email: order.customerEmail,
          phone: order.customerPhone,
          city: order.city,
          country: order.country,
          totalOrders: 1,
          totalSpent: order.total,
          lastOrderAt: order.createdAt,
          createdAt: order.createdAt,
        },
        ...customers,
      ];

  localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(nextCustomers));
}

export async function updateOrderStatusRecord(orderId: string, status: OrderStatus): Promise<Order[]> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('orders').update({ status }).eq('id', orderId);
  }
  const orders = await fetchOrders();
  const next = orders.map((o) =>
    o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
  );
  localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(next));
  return next;
}

export async function fetchCustomers(): Promise<Customer[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('last_order_at', { ascending: false });
    if (!error && data && data.length > 0) {
      return data.map((row) => ({
        id: String(row.id),
        fullName: String(row.full_name),
        email: String(row.email),
        phone: String(row.phone ?? ''),
        city: String(row.city ?? ''),
        country: String(row.country ?? ''),
        totalOrders: Number(row.total_orders ?? 0),
        totalSpent: Number(row.total_spent ?? 0),
        lastOrderAt: String(row.last_order_at ?? row.created_at),
        createdAt: String(row.created_at),
      }));
    }
  }

  const cached = localStorage.getItem(STORAGE_KEYS.customers);
  if (cached) {
    try {
      return JSON.parse(cached) as Customer[];
    } catch {
      return [];
    }
  }
  return [];
}

export async function saveCustomers(customers: Customer[]): Promise<void> {
  localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers));
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('contact_messages').insert(payload);
    return;
  }
  const existing = JSON.parse(localStorage.getItem('wow_contact_messages') || '[]');
  existing.unshift({ ...payload, createdAt: new Date().toISOString() });
  localStorage.setItem('wow_contact_messages', JSON.stringify(existing));
}
