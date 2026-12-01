import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_PRODUCTS } from '../data/initialProducts';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  createOrderRecord,
  fetchCustomers,
  fetchOrders,
  fetchProducts,
  removeProduct,
  saveCustomers,
  saveProduct,
  updateOrderStatusRecord,
} from '../services/dataService';
import type { CartItem, Customer, Order, OrderStatus, Product, SizeCode, ViewMode } from '../types';

interface StoreContextValue {
  products: Product[];
  orders: Order[];
  customers: Customer[];
  cart: CartItem[];
  wishlist: string[];
  viewMode: ViewMode;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: Product | null;
  lastOrder: Order | null;
  isAdminAuthenticated: boolean;
  adminEmail: string | null;
  toastMessage: string | null;
  setViewMode: (mode: ViewMode) => void;
  setIsCartOpen: (open: boolean) => void;
  setIsSearchOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;
  addToCart: (product: Product, size: SizeCode, quantity?: number) => void;
  removeFromCart: (productId: string, size: SizeCode) => void;
  updateCartQuantity: (productId: string, size: SizeCode, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  cartCount: number;
  cartSubtotal: number;
  shippingFee: number;
  cartTotal: number;
  upsertProduct: (product: Product, isNew: boolean) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  placeOrder: (customerInfo: {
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
  }) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  deleteCustomer: (customerId: string) => Promise<void>;
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  showToast: (msg: string) => void;
  resetCatalogToPdf: () => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_KEY = 'wow_mens_wear_cart_v1';
const WISHLIST_KEY = 'wow_mens_wear_wishlist_v1';
const LAST_ORDER_KEY = 'wow_mens_wear_last_order_v1';
const ADMIN_SESSION_KEY = 'wow_mens_wear_admin_session_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [lastOrder, setLastOrder] = useState<Order | null>(() => {
    try {
      const raw = localStorage.getItem(LAST_ORDER_KEY);
      return raw ? (JSON.parse(raw) as Order) : null;
    } catch {
      return null;
    }
  });
  const [viewMode, setViewMode] = useState<ViewMode>('hangers');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(() =>
    localStorage.getItem(ADMIN_SESSION_KEY)
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [loadedProducts, loadedOrders, loadedCustomers] = await Promise.all([
        fetchProducts(),
        fetchOrders(),
        fetchCustomers(),
      ]);
      if (!active) return;
      setProducts(loadedProducts);
      setOrders(loadedOrders);
      setCustomers(loadedCustomers);

      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user?.email) {
          setAdminEmail(data.session.user.email);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  const addToCart = useCallback(
    (product: Product, size: SizeCode, quantity = 1) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id && i.size === size);
        if (existing) {
          return prev.map((i) =>
            i.productId === product.id && i.size === size
              ? { ...i, quantity: i.quantity + quantity }
              : i
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            imageUrl: product.imageUrl,
            color: product.color,
            size,
            quantity,
          },
        ];
      });
      showToast(`Added ${product.name} (${size}) to bag`);
    },
    [showToast]
  );

  const removeFromCart = useCallback((productId: string, size: SizeCode) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
  }, []);

  const updateCartQuantity = useCallback((productId: string, size: SizeCode, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => !(i.productId === productId && i.size === size)));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId && i.size === size ? { ...i, quantity } : i))
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const shippingFee = useMemo(
    () => (cartSubtotal === 0 || cartSubtotal >= 1499 ? 0 : 99),
    [cartSubtotal]
  );
  const cartTotal = cartSubtotal + shippingFee;

  const upsertProduct = useCallback(
    async (product: Product, isNew: boolean) => {
      const updated = await saveProduct(product, isNew);
      setProducts(updated);
      showToast(isNew ? 'Product added to catalog' : 'Product updated');
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      const updated = await removeProduct(id);
      setProducts(updated);
      showToast('Product deleted');
    },
    [showToast]
  );

  const placeOrder = useCallback(
    async (customerInfo: {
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
    }) => {
      const now = new Date().toISOString();
      const order: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: `WOW-${Math.floor(100000 + Math.random() * 900000)}`,
        ...customerInfo,
        items: cart.map((item) => ({
          productId: item.productId,
          name: item.name,
          size: item.size,
          quantity: item.quantity,
          price: item.price,
          imageUrl: item.imageUrl,
        })),
        subtotal: cartSubtotal,
        shippingFee,
        total: cartTotal,
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
      };

      await createOrderRecord(order);
      // Deduct stock in catalog
      for (const item of cart) {
        const target = products.find((p) => p.id === item.productId);
        if (target) {
          const updatedStock = {
            ...target.stockBySize,
            [item.size]: Math.max(0, (target.stockBySize[item.size] ?? 0) - item.quantity),
          };
          await saveProduct({ ...target, stockBySize: updatedStock, updatedAt: now }, false);
        }
      }

      const [nextProducts, nextOrders, nextCustomers] = await Promise.all([
        fetchProducts(),
        fetchOrders(),
        fetchCustomers(),
      ]);
      setProducts(nextProducts);
      setOrders(nextOrders);
      setCustomers(nextCustomers);
      setLastOrder(order);
      localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
      clearCart();
      return order;
    },
    [cart, cartSubtotal, cartTotal, clearCart, products, shippingFee]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const next = await updateOrderStatusRecord(orderId, status);
      setOrders(next);
      showToast(`Order marked as ${status}`);
    },
    [showToast]
  );

  const deleteCustomer = useCallback(
    async (customerId: string) => {
      const next = customers.filter((c) => c.id !== customerId);
      setCustomers(next);
      await saveCustomers(next);
      showToast('Customer removed');
    },
    [customers, showToast]
  );

  const loginAdmin = useCallback(async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { ok: false, error: error.message };
      const signedEmail = data.user?.email ?? email;
      setAdminEmail(signedEmail);
      localStorage.setItem(ADMIN_SESSION_KEY, signedEmail);
      return { ok: true };
    }

    const expectedEmail = (import.meta.env.VITE_ADMIN_EMAIL as string) || 'admin@wowmenswear.com';
    if (email.trim().toLowerCase() === expectedEmail.toLowerCase() && password === 'wow2026') {
      setAdminEmail(email.trim());
      localStorage.setItem(ADMIN_SESSION_KEY, email.trim());
      return { ok: true };
    }
    return { ok: false, error: 'Invalid credentials. Use admin@wowmenswear.com / wow2026' };
  }, []);

  const logoutAdmin = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setAdminEmail(null);
    localStorage.removeItem(ADMIN_SESSION_KEY);
  }, []);

  const resetCatalogToPdf = useCallback(() => {
    localStorage.setItem('wow_mens_wear_products_v1', JSON.stringify(INITIAL_PRODUCTS));
    setProducts(INITIAL_PRODUCTS);
    showToast('Catalog restored to the 15 PDF garments');
  }, [showToast]);

  const value: StoreContextValue = {
    products,
    orders,
    customers,
    cart,
    wishlist,
    viewMode,
    isCartOpen,
    isSearchOpen,
    quickViewProduct,
    lastOrder,
    isAdminAuthenticated: Boolean(adminEmail),
    adminEmail,
    toastMessage,
    setViewMode,
    setIsCartOpen,
    setIsSearchOpen,
    setQuickViewProduct,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    toggleWishlist,
    isWishlisted,
    cartCount,
    cartSubtotal,
    shippingFee,
    cartTotal,
    upsertProduct,
    deleteProduct,
    placeOrder,
    updateOrderStatus,
    deleteCustomer,
    loginAdmin,
    logoutAdmin,
    showToast,
    resetCatalogToPdf,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
