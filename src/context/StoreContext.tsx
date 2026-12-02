import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_PRODUCTS } from '../data/initialProducts';
import {
  createOrderRecord,
  DEFAULT_CONTENT,
  deleteAdminProduct,
  deleteAdminUser,
  fetchAdminContent,
  fetchAdminOrders,
  fetchAdminStats,
  fetchAdminUsers,
  fetchCurrentAdmin,
  fetchCurrentCustomer,
  fetchProducts,
  fetchSiteContent,
  loginAdminAccount,
  loginCustomerAccount,
  logoutAdminAccount,
  logoutCustomerAccount,
  registerCustomerAccount,
  resetAdminProducts,
  saveAdminProduct,
  updateAdminContent,
  updateAdminOrderStatus,
  updateAdminUser,
} from '../services/dataService';
import type {
  AdminStats,
  AuthUser,
  CartItem,
  ContactMessage,
  Order,
  OrderStatus,
  Product,
  SiteContent,
  SizeCode,
  ViewMode,
} from '../types';

interface StoreContextValue {
  products: Product[];
  siteContent: SiteContent;
  cart: CartItem[];
  wishlist: string[];
  viewMode: ViewMode;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  quickViewProduct: Product | null;
  lastOrder: Order | null;
  toastMessage: string | null;

  // Separate Customer Session ("user")
  currentUser: AuthUser | null;
  userSessionChecked: boolean;
  loginUser: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerUser: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logoutUser: () => Promise<void>;

  // Separate Admin Session ("admin")
  adminUser: AuthUser | null;
  adminSessionChecked: boolean;
  adminStats: AdminStats | null;
  adminOrders: Order[];
  adminUsers: AuthUser[];
  adminMessages: ContactMessage[];
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  refreshAdminData: () => Promise<void>;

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

  upsertProduct: (product: Product, isNew: boolean) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  resetCatalogToPdf: () => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  toggleUserStatus: (userId: string, isActive: boolean) => Promise<void>;
  removeUserAccount: (userId: string) => Promise<void>;
  saveContent: (patch: Partial<SiteContent>) => Promise<void>;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_KEY = 'wow_mens_wear_cart_v1';
const WISHLIST_KEY = 'wow_mens_wear_wishlist_v1';
const LAST_ORDER_KEY = 'wow_mens_wear_last_order_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_CONTENT);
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

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [userSessionChecked, setUserSessionChecked] = useState(false);

  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);
  const [adminSessionChecked, setAdminSessionChecked] = useState(false);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminUsers, setAdminUsers] = useState<AuthUser[]>([]);
  const [adminMessages, setAdminMessages] = useState<ContactMessage[]>([]);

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
      const [loadedProducts, loadedContent, userSession, adminSession] = await Promise.all([
        fetchProducts(),
        fetchSiteContent(),
        fetchCurrentCustomer(),
        fetchCurrentAdmin(),
      ]);
      if (!active) return;
      setProducts(loadedProducts);
      setSiteContent(loadedContent);
      setCurrentUser(userSession);
      setUserSessionChecked(true);
      setAdminUser(adminSession);
      setAdminSessionChecked(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const refreshAdminData = useCallback(async () => {
    const [stats, orders, users, contentRes, refreshedProducts] = await Promise.all([
      fetchAdminStats(),
      fetchAdminOrders(),
      fetchAdminUsers(),
      fetchAdminContent(),
      fetchProducts(),
    ]);
    setAdminStats(stats);
    setAdminOrders(orders);
    setAdminUsers(users);
    setAdminMessages(contentRes.messages);
    setSiteContent(contentRes.content);
    setProducts(refreshedProducts);
  }, []);

  useEffect(() => {
    if (adminUser && adminUser.role === 'admin') {
      refreshAdminData().catch(() => {
        // Session expired or unauthorized
        setAdminUser(null);
      });
    }
  }, [adminUser, refreshAdminData]);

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

  // Customer Auth Actions
  const loginUser = useCallback(async (email: string, password: string) => {
    try {
      const user = await loginCustomerAccount(email, password);
      setCurrentUser(user);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }, []);

  const registerUser = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      password: string;
      phone?: string;
      city?: string;
    }) => {
      try {
        const user = await registerCustomerAccount(payload);
        setCurrentUser(user);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: (err as Error).message };
      }
    },
    []
  );

  const logoutUser = useCallback(async () => {
    await logoutCustomerAccount();
    setCurrentUser(null);
    showToast('Signed out');
  }, [showToast]);

  // Admin Auth Actions
  const loginAdmin = useCallback(async (email: string, password: string) => {
    try {
      const admin = await loginAdminAccount(email, password);
      setAdminUser(admin);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }, []);

  const logoutAdmin = useCallback(async () => {
    await logoutAdminAccount();
    setAdminUser(null);
    setAdminStats(null);
    setAdminOrders([]);
    setAdminUsers([]);
  }, []);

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
      const order = await createOrderRecord({
        ...customerInfo,
        items: cart.map((i) => ({
          productId: i.productId,
          size: i.size,
          quantity: i.quantity,
        })),
      });
      const updatedProducts = await fetchProducts();
      setProducts(updatedProducts);
      setLastOrder(order);
      localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
      clearCart();
      return order;
    },
    [cart, clearCart]
  );

  const upsertProduct = useCallback(
    async (product: Product, isNew: boolean) => {
      const updated = await saveAdminProduct(product, isNew);
      setProducts(updated);
      await refreshAdminData();
      showToast(isNew ? 'Product added to catalog' : 'Product updated');
    },
    [refreshAdminData, showToast]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      const updated = await deleteAdminProduct(id);
      setProducts(updated);
      await refreshAdminData();
      showToast('Product deleted');
    },
    [refreshAdminData, showToast]
  );

  const resetCatalogToPdf = useCallback(async () => {
    const updated = await resetAdminProducts();
    setProducts(updated);
    await refreshAdminData();
    showToast('Catalog restored to the 15 PDF garments');
  }, [refreshAdminData, showToast]);

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      const next = await updateAdminOrderStatus(orderId, status);
      setAdminOrders(next);
      await refreshAdminData();
      showToast(`Order marked as ${status}`);
    },
    [refreshAdminData, showToast]
  );

  const toggleUserStatus = useCallback(
    async (userId: string, isActive: boolean) => {
      await updateAdminUser(userId, { isActive });
      await refreshAdminData();
      showToast(isActive ? 'User account enabled' : 'User account suspended');
    },
    [refreshAdminData, showToast]
  );

  const removeUserAccount = useCallback(
    async (userId: string) => {
      await deleteAdminUser(userId);
      await refreshAdminData();
      showToast('User removed');
    },
    [refreshAdminData, showToast]
  );

  const saveContent = useCallback(
    async (patch: Partial<SiteContent>) => {
      const next = await updateAdminContent(patch);
      setSiteContent(next);
      showToast('Website content updated');
    },
    [showToast]
  );

  const value: StoreContextValue = {
    products,
    siteContent,
    cart,
    wishlist,
    viewMode,
    isCartOpen,
    isSearchOpen,
    quickViewProduct,
    lastOrder,
    toastMessage,
    currentUser,
    userSessionChecked,
    loginUser,
    registerUser,
    logoutUser,
    adminUser,
    adminSessionChecked,
    adminStats,
    adminOrders,
    adminUsers,
    adminMessages,
    loginAdmin,
    logoutAdmin,
    refreshAdminData,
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
    placeOrder,
    upsertProduct,
    deleteProduct,
    resetCatalogToPdf,
    updateOrderStatus,
    toggleUserStatus,
    removeUserAccount,
    saveContent,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
