import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Database,
  Edit3,
  Lock,
  LogOut,
  Package,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { isSupabaseConfigured } from '../lib/supabase';
import { uploadProductImage } from '../services/dataService';
import { ALL_SIZES, type OrderStatus, type Product, type SizeCode } from '../types';
import { formatPrice, getTotalStock, slugify } from '../utils/format';

type AdminTab = 'products' | 'orders' | 'customers';

const EMPTY_STOCK: Record<SizeCode, number> = { S: 10, M: 15, L: 15, XL: 10, XXL: 8 };

export const AdminDashboardPage: React.FC = () => {
  const {
    products,
    orders,
    customers,
    isAdminAuthenticated,
    adminEmail,
    loginAdmin,
    logoutAdmin,
    upsertProduct,
    deleteProduct,
    updateOrderStatus,
    deleteCustomer,
    resetCatalogToPdf,
  } = useStore();

  usePageMeta(
    "Admin Dashboard | WOW MEN'S WEAR",
    "Manage products, pricing, sizes, stock, orders, and customers for WOW MEN'S WEAR."
  );

  const [email, setEmail] = useState('admin@wowmenswear.com');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>('products');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state for Add / Edit Product
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? o.total : 0), 0),
    [orders]
  );

  const lowStockCount = useMemo(
    () => products.filter((p) => getTotalStock(p) < 15).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      `${p.name} ${p.category} ${p.collection} ${p.color}`.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await loginAdmin(email, password);
    if (!res.ok) setAuthError(res.error || 'Authentication failed');
  };

  const openNewProductModal = () => {
    const now = new Date().toISOString();
    setIsCreatingNew(true);
    setEditingProduct({
      id: `wow-${Date.now()}`,
      slug: '',
      name: '',
      description: '',
      price: 1499,
      compareAtPrice: 1899,
      category: 'Graphic T-Shirts',
      collection: 'Core Archive',
      color: 'Black',
      colorHex: '#171717',
      sizes: [...ALL_SIZES],
      stockBySize: { ...EMPTY_STOCK },
      imageUrl: '/products/garment-01.png',
      modelImageUrl: null,
      secondaryImages: [],
      isNewArrival: true,
      isFeaturedRail: true,
      sortOrder: products.length + 1,
      createdAt: now,
      updatedAt: now,
    });
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'imageUrl' | 'modelImageUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingImage(true);
    try {
      const url = await uploadProductImage(file);
      setEditingProduct({
        ...editingProduct,
        [field]: url,
        secondaryImages:
          field === 'imageUrl'
            ? [url, ...editingProduct.secondaryImages.filter((x) => x !== editingProduct.imageUrl)]
            : editingProduct.secondaryImages,
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const prepared: Product = {
      ...editingProduct,
      slug: editingProduct.slug.trim() || slugify(editingProduct.name) || `item-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    await upsertProduct(prepared, isCreatingNew);
    setEditingProduct(null);
    setIsCreatingNew(false);
  };

  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-[80vh] bg-ivory flex items-center justify-center px-4 py-16">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-[28px] border border-stone-200 bg-white p-8 sm:p-10 shadow-luxury space-y-6"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-obsidian text-ivory">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-ash">
                WOW MEN&apos;S WEAR
              </p>
              <h1 className="font-display text-3xl font-semibold text-obsidian">Admin Studio</h1>
            </div>
          </div>

          <div className="rounded-2xl bg-alabaster px-4 py-3 text-xs text-ash space-y-1">
            <div className="flex items-center gap-2 font-semibold text-obsidian">
              <Database className="w-3.5 h-3.5 text-champagne" />
              <span>
                {isSupabaseConfigured
                  ? 'Connected to Supabase Auth & PostgreSQL'
                  : 'Local Studio Persistence Mode (Supabase Ready)'}
              </span>
            </div>
            {!isSupabaseConfigured && (
              <p className="font-mono text-[11px]">
                Demo login: <strong>admin@wowmenswear.com</strong> / <strong>wow2026</strong>
              </p>
            )}
          </div>

          {authError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {authError}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                Admin Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-obsidian py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ivory hover:bg-graphite transition"
          >
            Sign In to Dashboard
          </button>
        </motion.form>
      </div>
    );
  }

  return (
    <div className="min-h-[82vh] bg-ivory py-10 sm:py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 space-y-8">
        {/* Top Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-stone-200 pb-6">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-ash">
              Operations Console • {adminEmail}
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-5xl font-semibold text-obsidian">
              Admin Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-[11px] font-mono uppercase tracking-wider text-obsidian">
              <Database className="w-3.5 h-3.5 text-champagne" />
              <span>{isSupabaseConfigured ? 'Supabase Live' : 'Local Store'}</span>
            </span>

            <button
              type="button"
              onClick={resetCatalogToPdf}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-obsidian hover:border-obsidian transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset PDF Catalog</span>
            </button>

            <button
              type="button"
              onClick={logoutAdmin}
              className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory hover:bg-graphite transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-ash">
              Catalog Products
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-obsidian">
              {products.length}
            </p>
            <p className="mt-1 text-xs text-ash">{lowStockCount} low-stock alerts</p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-ash">Orders</p>
            <p className="mt-2 font-display text-3xl font-semibold text-obsidian">
              {orders.length}
            </p>
            <p className="mt-1 text-xs text-ash">
              {orders.filter((o) => o.status === 'Pending').length} pending fulfillment
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-ash">Revenue</p>
            <p className="mt-2 font-display text-3xl font-semibold text-obsidian">
              {formatPrice(totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-ash">Net active orders</p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-ash">Customers</p>
            <p className="mt-2 font-display text-3xl font-semibold text-obsidian">
              {customers.length}
            </p>
            <p className="mt-1 text-xs text-ash">Registered buyers</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-full border border-stone-300 bg-alabaster p-1">
            {[
              { id: 'products' as AdminTab, label: 'Products & Stock', icon: ShoppingBag },
              { id: 'orders' as AdminTab, label: 'Orders', icon: Package },
              { id: 'customers' as AdminTab, label: 'Customers', icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                    active ? 'bg-obsidian text-ivory' : 'text-ash hover:text-obsidian'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {tab === 'products' && (
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter products..."
                className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs focus:border-obsidian focus:outline-none"
              />
              <button
                type="button"
                onClick={openNewProductModal}
                className="inline-flex items-center gap-2 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-ivory hover:bg-graphite transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          )}
        </div>

        {/* PRODUCTS TAB */}
        {tab === 'products' && (
          <div className="overflow-x-auto rounded-[24px] border border-stone-200 bg-white">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-stone-200 bg-alabaster/80 text-[10px] font-mono uppercase tracking-[0.18em] text-ash">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-4 py-4">Category</th>
                  <th className="px-4 py-4">Price</th>
                  <th className="px-4 py-4">Sizes &amp; Stock</th>
                  <th className="px-4 py-4">Flags</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-alabaster/40 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-14 w-14 rounded-xl bg-alabaster object-contain p-1 shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-obsidian">{product.name}</p>
                          <p className="text-xs text-ash">
                            {product.collection} • {product.color}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-mono text-obsidian">
                      {product.category}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-obsidian">
                      {formatPrice(product.price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {ALL_SIZES.map((s) => (
                          <span
                            key={s}
                            className="rounded-md bg-alabaster px-2 py-0.5 font-mono text-[10px] text-obsidian"
                          >
                            {s}:{product.stockBySize[s] ?? 0}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[10px] font-mono uppercase">
                      <div className="flex flex-col gap-1">
                        {product.isNewArrival && (
                          <span className="w-fit rounded-full bg-champagne/30 px-2 py-0.5 text-obsidian">
                            New Arrival
                          </span>
                        )}
                        {product.isFeaturedRail && (
                          <span className="w-fit rounded-full bg-stone-200 px-2 py-0.5 text-obsidian">
                            On Rail
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCreatingNew(false);
                            setEditingProduct(product);
                          }}
                          className="rounded-full border border-stone-300 p-2 text-obsidian hover:bg-obsidian hover:text-ivory transition"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(product.id)}
                          className="rounded-full border border-stone-300 p-2 text-ash hover:border-red-500 hover:text-red-600 transition"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === 'orders' && (
          <div className="overflow-x-auto rounded-[24px] border border-stone-200 bg-white">
            {orders.length === 0 ? (
              <div className="p-14 text-center text-sm text-ash">
                No customer orders yet. Place a test checkout order from the storefront to inspect
                it here.
              </div>
            ) : (
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-stone-200 bg-alabaster/80 text-[10px] font-mono uppercase tracking-[0.18em] text-ash">
                  <tr>
                    <th className="px-5 py-4">Order</th>
                    <th className="px-4 py-4">Customer</th>
                    <th className="px-4 py-4">Items</th>
                    <th className="px-4 py-4">Total</th>
                    <th className="px-5 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-alabaster/40">
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-semibold text-obsidian">
                          {order.orderNumber}
                        </p>
                        <p className="text-[11px] text-ash">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-obsidian">{order.customerName}</p>
                        <p className="text-xs text-ash">
                          {order.customerEmail} • {order.city}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs text-ash">
                        {order.items
                          .map((i) => `${i.name} (${i.size}×${i.quantity})`)
                          .join(', ')}
                      </td>
                      <td className="px-4 py-4 font-mono font-semibold text-obsidian">
                        {formatPrice(order.total)}
                      </td>
                      <td className="px-5 py-4">
                        <select
                          aria-label={`Update status for ${order.orderNumber}`}
                          value={order.status}
                          onChange={(e) =>
                            updateOrderStatus(order.id, e.target.value as OrderStatus)
                          }
                          className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-obsidian focus:border-obsidian focus:outline-none"
                        >
                          {(['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as OrderStatus[]).map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* CUSTOMERS TAB */}
        {tab === 'customers' && (
          <div className="overflow-x-auto rounded-[24px] border border-stone-200 bg-white">
            {customers.length === 0 ? (
              <div className="p-14 text-center text-sm text-ash">
                Customers appear automatically once orders are placed at checkout.
              </div>
            ) : (
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-stone-200 bg-alabaster/80 text-[10px] font-mono uppercase tracking-[0.18em] text-ash">
                  <tr>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-4 py-4">Phone</th>
                    <th className="px-4 py-4">Location</th>
                    <th className="px-4 py-4">Orders</th>
                    <th className="px-4 py-4">Lifetime Spend</th>
                    <th className="px-5 py-4 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-alabaster/40">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-obsidian">{customer.fullName}</p>
                        <p className="text-xs text-ash">{customer.email}</p>
                      </td>
                      <td className="px-4 py-4 text-xs font-mono text-obsidian">
                        {customer.phone}
                      </td>
                      <td className="px-4 py-4 text-xs text-ash">
                        {customer.city}, {customer.country}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-obsidian">
                        {customer.totalOrders}
                      </td>
                      <td className="px-4 py-4 font-mono font-semibold text-obsidian">
                        {formatPrice(customer.totalSpent)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => deleteCustomer(customer.id)}
                          className="rounded-full border border-stone-300 p-2 text-ash hover:border-red-500 hover:text-red-600 transition"
                          aria-label={`Remove ${customer.fullName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-sm"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] bg-ivory p-6 sm:p-8 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h2 className="font-display text-3xl font-semibold text-obsidian">
                {isCreatingNew ? 'Add New Garment' : 'Edit Garment'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-full p-2 hover:bg-stone-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Image Uploads */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-ash">
                  Primary Garment Image
                </p>
                <div className="flex h-36 items-center justify-center rounded-xl bg-alabaster p-2">
                  <img
                    src={editingProduct.imageUrl}
                    alt="Preview"
                    className="h-full object-contain"
                  />
                </div>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-stone-300 py-2 text-xs font-semibold hover:border-obsidian">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload Garment PNG'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, 'imageUrl')}
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-ash">
                  Optional Custom Model Photo
                </p>
                <div className="flex h-36 items-center justify-center rounded-xl bg-alabaster p-2 text-center text-xs text-ash">
                  {editingProduct.modelImageUrl ? (
                    <img
                      src={editingProduct.modelImageUrl}
                      alt="Model preview"
                      className="h-full object-contain"
                    />
                  ) : (
                    <span>Uses studio male silhouette with exact garment</span>
                  )}
                </div>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-stone-300 py-2 text-xs font-semibold hover:border-obsidian">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Model Shot</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, 'modelImageUrl')}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Product Name *
                </label>
                <input
                  required
                  type="text"
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Price (INR) *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={editingProduct.price}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Compare-at Price
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.compareAtPrice ?? ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      compareAtPrice: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Category
                </label>
                <input
                  type="text"
                  value={editingProduct.category}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Collection
                </label>
                <input
                  type="text"
                  value={editingProduct.collection}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, collection: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Color Name
                </label>
                <input
                  type="text"
                  value={editingProduct.color}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, color: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Swatch Color
                </label>
                <input
                  type="color"
                  value={editingProduct.colorHex}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, colorHex: e.target.value })
                  }
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white p-1"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Sizes & Stock per size */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-ash">
                Sizes &amp; Stock Inventory
              </p>
              <div className="grid grid-cols-5 gap-2.5">
                {ALL_SIZES.map((sz) => {
                  const enabled = editingProduct.sizes.includes(sz);
                  return (
                    <div
                      key={sz}
                      className="rounded-xl border border-stone-200 bg-white p-2.5 text-center space-y-1.5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            sizes: enabled
                              ? editingProduct.sizes.filter((s) => s !== sz)
                              : [...editingProduct.sizes, sz],
                          })
                        }
                        className={`w-full rounded-lg py-1 font-mono text-xs font-semibold ${
                          enabled ? 'bg-obsidian text-ivory' : 'bg-stone-100 text-ash'
                        }`}
                      >
                        {sz}
                      </button>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.stockBySize[sz] ?? 0}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            stockBySize: {
                              ...editingProduct.stockBySize,
                              [sz]: Math.max(0, Number(e.target.value)),
                            },
                          })
                        }
                        className="w-full rounded-lg border border-stone-200 px-1.5 py-1 text-center font-mono text-xs"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 text-xs font-medium text-obsidian cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.isNewArrival}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, isNewArrival: e.target.checked })
                  }
                />
                <span>New Arrival</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-medium text-obsidian cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.isFeaturedRail}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, isFeaturedRail: e.target.checked })
                  }
                />
                <span>Display on Interactive Rail</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 border-t border-stone-200 pt-4">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-full border border-stone-300 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-obsidian px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-ivory hover:bg-graphite"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
