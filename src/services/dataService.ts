import { INITIAL_PRODUCTS } from '../data/initialProducts';
import type {
  AdminStats,
  AuthUser,
  ContactMessage,
  Order,
  OrderStatus,
  Product,
  SiteContent,
} from '../types';

// Production API URL via environment variable (empty string uses same-origin Vercel Serverless /api/*)
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const USER_TOKEN_KEY = 'wow_show_user_token';
const ADMIN_TOKEN_KEY = 'wow_show_admin_token';

export const DEFAULT_CONTENT: SiteContent = {
  announcementItems: [
    'New Collection Available.',
    'Free Shipping on Selected Orders.',
    'Latest Streetwear Arrivals.',
  ],
  heroBadge: 'Wow Show — Season 2026',
  heroHeadline: 'STYLE THAT SPEAKS WITHOUT WORDS.',
  heroSubheading:
    "Discover your next favourite look. Explore exclusive men's streetwear and graphic T-shirts.",
  brandTagline: 'WEAR YOUR STYLE. OWN YOUR ATTITUDE.',
  brandStatement: 'Curated oversized silhouettes, graphic artwork, and streetwear jerseys.',
  aboutIntro:
    'Wow Show was built around one conviction: everyday menswear should never blend into the background. Our curated drops unite oversized streetwear silhouettes, anime-inspired graphic jerseys, and bold contemporary art prints.',
  contactEmail: 'concierge@wowshow.com',
  contactPhone: '+91 98000 00000',
  contactAddress: 'Wow Show Studio Flagship, India',
};

function getScopeToken(path: string): string | null {
  try {
    if (path.startsWith('/api/admin')) {
      return sessionStorage.getItem(ADMIN_TOKEN_KEY) || sessionStorage.getItem(USER_TOKEN_KEY);
    }
    return sessionStorage.getItem(USER_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getScopeToken(path);
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
    ...init,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

// Public Storefront APIs
export async function fetchProducts(): Promise<Product[]> {
  try {
    const data = await apiFetch<{ products: Product[] }>('/api/products');
    return data.products;
  } catch {
    return INITIAL_PRODUCTS;
  }
}

export async function fetchSiteContent(): Promise<SiteContent> {
  try {
    const data = await apiFetch<{ content: SiteContent }>('/api/content');
    return { ...DEFAULT_CONTENT, ...data.content };
  } catch {
    return DEFAULT_CONTENT;
  }
}

export async function createOrderRecord(payload: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  paymentMethod: string;
  notes?: string;
  items: Array<{ productId: string; size: string; quantity: number }>;
}): Promise<Order> {
  const data = await apiFetch<{ order: Order }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.order;
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  await apiFetch('/api/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Separate User Auth APIs (role: "user")
export async function registerCustomerAccount(payload: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  city?: string;
}): Promise<AuthUser> {
  const data = await apiFetch<{ user: AuthUser; token?: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (data.token) sessionStorage.setItem(USER_TOKEN_KEY, data.token);
  return data.user;
}

export async function loginCustomerAccount(email: string, password: string): Promise<AuthUser> {
  const data = await apiFetch<{ user: AuthUser; token?: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (data.token) sessionStorage.setItem(USER_TOKEN_KEY, data.token);
  return data.user;
}

export async function logoutCustomerAccount(): Promise<void> {
  sessionStorage.removeItem(USER_TOKEN_KEY);
  await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
}

export async function fetchCurrentCustomer(): Promise<AuthUser | null> {
  try {
    const data = await apiFetch<{ user: AuthUser }>('/api/auth/me');
    return data.user;
  } catch {
    return null;
  }
}

export async function fetchCustomerOrders(): Promise<Order[]> {
  const data = await apiFetch<{ orders: Order[] }>('/api/user/orders');
  return data.orders;
}

// Separate Admin Auth APIs (role: "admin")
export async function loginAdminAccount(email: string, password: string): Promise<AuthUser> {
  const data = await apiFetch<{ admin: AuthUser; token?: string }>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (data.token) sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
  return data.admin;
}

export async function logoutAdminAccount(): Promise<void> {
  sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  await apiFetch('/api/admin/auth/logout', { method: 'POST' }).catch(() => undefined);
}

export async function fetchCurrentAdmin(): Promise<AuthUser | null> {
  try {
    const data = await apiFetch<{ admin: AuthUser }>('/api/admin/auth/me');
    return data.admin;
  } catch {
    return null;
  }
}

// Protected Admin APIs
export async function fetchAdminStats(): Promise<AdminStats> {
  const data = await apiFetch<{ stats: AdminStats }>('/api/admin/stats');
  return data.stats;
}

export async function saveAdminProduct(product: Product, isNew: boolean): Promise<Product[]> {
  if (isNew) {
    const data = await apiFetch<{ products: Product[] }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(product),
    });
    return data.products;
  }
  const data = await apiFetch<{ products: Product[] }>(
    `/api/admin/products/${encodeURIComponent(product.id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(product),
    }
  );
  return data.products;
}

export async function deleteAdminProduct(id: string): Promise<Product[]> {
  const data = await apiFetch<{ products: Product[] }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
  return data.products;
}

export async function resetAdminProducts(): Promise<Product[]> {
  const data = await apiFetch<{ products: Product[] }>('/api/admin/products/reset', {
    method: 'POST',
  });
  return data.products;
}

export async function uploadAdminImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
  const data = await apiFetch<{ url: string }>('/api/admin/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
  return data.url;
}

export async function fetchAdminOrders(): Promise<Order[]> {
  const data = await apiFetch<{ orders: Order[] }>('/api/admin/orders');
  return data.orders;
}

export async function updateAdminOrderStatus(orderId: string, status: OrderStatus): Promise<Order[]> {
  const data = await apiFetch<{ orders: Order[] }>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
  return data.orders;
}

export async function fetchAdminUsers(): Promise<AuthUser[]> {
  const data = await apiFetch<{ users: AuthUser[] }>('/api/admin/users');
  return data.users;
}

export async function updateAdminUser(
  userId: string,
  patch: { isActive?: boolean; role?: 'user' | 'admin'; fullName?: string }
): Promise<AuthUser> {
  const data = await apiFetch<{ user: AuthUser }>(
    `/api/admin/users/${encodeURIComponent(userId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }
  );
  return data.user;
}

export async function deleteAdminUser(userId: string): Promise<void> {
  await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminContent(): Promise<{
  content: SiteContent;
  messages: ContactMessage[];
}> {
  return apiFetch<{ content: SiteContent; messages: ContactMessage[] }>('/api/admin/content');
}

export async function updateAdminContent(content: Partial<SiteContent>): Promise<SiteContent> {
  const data = await apiFetch<{ content: SiteContent }>('/api/admin/content', {
    method: 'PUT',
    body: JSON.stringify(content),
  });
  return data.content;
}
