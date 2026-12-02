import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Edit3,
  ExternalLink,
  FileText,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { uploadAdminImage } from '../services/dataService';
import { ALL_SIZES, type OrderStatus, type Product, type SiteContent, type SizeCode } from '../types';
import { formatPrice, slugify } from '../utils/format';

type AdminTab = 'overview' | 'products' | 'orders' | 'users' | 'content';

const EMPTY_STOCK: Record<SizeCode, number> = { S: 10, M: 15, L: 15, XL: 10, XXL: 8 };

export const AdminDashboardPage: React.FC = () => {
  const {
    products,
    siteContent,
    adminUser,
    adminStats,
    adminOrders,
    adminUsers,
    adminMessages,
    logoutAdmin,
    upsertProduct,
    deleteProduct,
    resetCatalogToPdf,
    updateOrderStatus,
    toggleUserStatus,
    removeUserAccount,
    saveContent,
  } = useStore();

  usePageMeta(
    'Admin Portal | Wow Show',
    'Protected operations portal for managing Wow Show products, orders, users, statistics, and content.'
  );

  const [tab, setTab] = useState<AdminTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [contentForm, setContentForm] = useState<SiteContent>(siteContent);
  const [announcementText, setAnnouncementText] = useState(
    siteContent.announcementItems.join('\n')
  );

  useEffect(() => {
    setContentForm(siteContent);
    setAnnouncementText(siteContent.announcementItems.join('\n'));
  }, [siteContent]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      `${p.name} ${p.category} ${p.collection} ${p.color}`.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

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
      const url = await uploadAdminImage(file);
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

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = announcementText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    await saveContent({
      ...contentForm,
      announcementItems: lines.length > 0 ? lines : siteContent.announcementItems,
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-obsidian">
      {/* Standalone Admin Portal Header (Completely Separate from User Website) */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0A0C] text-ivory">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 sm:px-8 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-champagne text-obsidian">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-champagne">
                Wow Show • Admin Portal
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-semibold">
                Operations Control Center
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center rounded-full border border-white/15 px-3.5 py-1.5 text-[11px] font-mono text-stone-300">
              {adminUser?.email} (Admin)
            </span>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory hover:bg-white/10 transition"
            >
              <span>Open User Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={logoutAdmin}
              className="inline-flex items-center gap-1.5 rounded-full bg-champagne px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-obsidian hover:bg-white transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8 sm:py-10 space-y-8">
        {/* KPI Statistics Strip */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-ash">
              Total Revenue
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-obsidian">
              {formatPrice(adminStats?.totalRevenue ?? 0)}
            </p>
            <p className="mt-1 text-xs text-ash">Active storefront sales</p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-ash">Orders</p>
            <p className="mt-2 font-display text-3xl font-semibold text-obsidian">
              {adminStats?.totalOrders ?? adminOrders.length}
            </p>
            <p className="mt-1 text-xs text-ash">
              {adminStats?.pendingOrders ?? 0} pending fulfillment
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-ash">Products</p>
            <p className="mt-2 font-display text-3xl font-semibold text-obsidian">
              {adminStats?.totalProducts ?? products.length}
            </p>
            <p className="mt-1 text-xs text-ash">
              {adminStats?.lowStockProducts ?? 0} low-stock alerts
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-ash">Users</p>
            <p className="mt-2 font-display text-3xl font-semibold text-obsidian">
              {adminStats?.totalUsers ?? adminUsers.filter((u) => u.role === 'user').length}
            </p>
            <p className="mt-1 text-xs text-ash">
              {adminStats?.totalMessages ?? adminMessages.length} inquiries
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-stone-300 bg-white p-1.5">
            {[
              { id: 'overview' as AdminTab, label: 'Statistics', icon: BarChart3 },
              { id: 'products' as AdminTab, label: 'Products & Stock', icon: ShoppingBag },
              { id: 'orders' as AdminTab, label: 'Orders', icon: Package },
              { id: 'users' as AdminTab, label: 'Users', icon: Users },
              { id: 'content' as AdminTab, label: 'Website Content', icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${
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
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs focus:border-obsidian focus:outline-none"
              />
              <button
                type="button"
                onClick={resetCatalogToPdf}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:border-obsidian"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset PDF</span>
              </button>
              <button
                type="button"
                onClick={openNewProductModal}
                className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-ivory hover:bg-graphite"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>
          )}
        </div>

        {/* TAB: OVERVIEW */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-[24px] border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-obsidian">Recent Orders</h2>
              {adminOrders.length === 0 ? (
                <p className="py-10 text-center text-sm text-ash">No orders placed yet.</p>
              ) : (
                <div className="space-y-3">
                  {adminOrders.slice(0, 6).map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between rounded-xl bg-alabaster px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-obsidian">{o.orderNumber}</p>
                        <p className="text-ash">
                          {o.customerName} • {o.city}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-semibold text-obsidian">
                          {formatPrice(o.total)}
                        </p>
                        <p className="font-mono text-[10px] uppercase text-ash">{o.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-[24px] border border-stone-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-obsidian flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-champagne" />
                <span>Customer Messages</span>
              </h2>
              {adminMessages.length === 0 ? (
                <p className="py-10 text-center text-sm text-ash">No contact messages yet.</p>
              ) : (
                <div className="space-y-3">
                  {adminMessages.slice(0, 5).map((m) => (
                    <div key={m.id} className="rounded-xl bg-alabaster p-3.5 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="font-semibold text-obsidian">{m.name}</span>
                        <span className="text-ash">{m.email}</span>
                      </div>
                      <p className="font-medium text-obsidian">{m.subject}</p>
                      <p className="text-ash">{m.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: PRODUCTS */}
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

        {/* TAB: ORDERS */}
        {tab === 'orders' && (
          <div className="overflow-x-auto rounded-[24px] border border-stone-200 bg-white">
            {adminOrders.length === 0 ? (
              <div className="p-14 text-center text-sm text-ash">
                No customer orders yet. Orders placed on the User Website appear here immediately.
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
                  {adminOrders.map((order) => (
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
                          {(
                            ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as OrderStatus[]
                          ).map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB: USERS */}
        {tab === 'users' && (
          <div className="overflow-x-auto rounded-[24px] border border-stone-200 bg-white">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-stone-200 bg-alabaster/80 text-[10px] font-mono uppercase tracking-[0.18em] text-ash">
                <tr>
                  <th className="px-5 py-4">User</th>
                  <th className="px-4 py-4">Role</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Orders</th>
                  <th className="px-4 py-4">Total Spend</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {adminUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-alabaster/40">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-obsidian">{u.fullName}</p>
                      <p className="text-xs text-ash">{u.email}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                          u.role === 'admin'
                            ? 'bg-obsidian text-champagne'
                            : 'bg-alabaster text-obsidian'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs">
                      {u.isActive ? 'Active' : 'Suspended'}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs">{u.totalOrders ?? 0}</td>
                    <td className="px-4 py-4 font-mono font-semibold">
                      {formatPrice(u.totalSpent ?? 0)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {u.id !== adminUser?.id && (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u.id, !u.isActive)}
                            className="rounded-full border border-stone-300 px-3 py-1 text-[11px] font-medium hover:border-obsidian"
                          >
                            {u.isActive ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeUserAccount(u.id)}
                            className="rounded-full border border-stone-300 p-2 text-ash hover:border-red-500 hover:text-red-600"
                            aria-label={`Delete ${u.email}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB: WEBSITE CONTENT */}
        {tab === 'content' && (
          <form
            onSubmit={handleSaveContent}
            className="rounded-[24px] border border-stone-200 bg-white p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-obsidian">
                  Storefront Content Editor
                </h2>
                <p className="text-xs text-ash">
                  Changes published here update the live User Website immediately.
                </p>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-ivory hover:bg-graphite"
              >
                <Save className="w-4 h-4" />
                <span>Publish Changes</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Announcement Bar Messages (One per line)
                </label>
                <textarea
                  rows={3}
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Hero Badge
                </label>
                <input
                  type="text"
                  value={contentForm.heroBadge}
                  onChange={(e) => setContentForm({ ...contentForm, heroBadge: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Brand Tagline
                </label>
                <input
                  type="text"
                  value={contentForm.brandTagline}
                  onChange={(e) => setContentForm({ ...contentForm, brandTagline: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={contentForm.heroHeadline}
                  onChange={(e) => setContentForm({ ...contentForm, heroHeadline: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Hero Subheading
                </label>
                <textarea
                  rows={2}
                  value={contentForm.heroSubheading}
                  onChange={(e) =>
                    setContentForm({ ...contentForm, heroSubheading: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  About Us Intro
                </label>
                <textarea
                  rows={3}
                  value={contentForm.aboutIntro}
                  onChange={(e) => setContentForm({ ...contentForm, aboutIntro: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Contact Email
                </label>
                <input
                  type="email"
                  value={contentForm.contactEmail}
                  onChange={(e) => setContentForm({ ...contentForm, contactEmail: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={contentForm.contactPhone}
                  onChange={(e) => setContentForm({ ...contentForm, contactPhone: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm"
                />
              </div>
            </div>
          </form>
        )}
      </main>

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
