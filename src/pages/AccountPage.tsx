import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, Package, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchCustomerOrders } from '../services/dataService';
import type { Order } from '../types';
import { formatPrice } from '../utils/format';

export const AccountPage: React.FC = () => {
  const { currentUser, userSessionChecked, logoutUser } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  usePageMeta('My Account | Wow Show', 'View your Wow Show customer profile and order history.');

  useEffect(() => {
    if (!currentUser) return;
    fetchCustomerOrders()
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [currentUser]);

  if (!userSessionChecked) {
    return <div className="min-h-[60vh] bg-ivory flex items-center justify-center text-sm text-ash">Loading account...</div>;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-[75vh] bg-ivory py-12 sm:py-16"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-8 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-stone-200 pb-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-obsidian text-ivory">
              <User className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-ash">
                Customer Account
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-obsidian">
                {currentUser.fullName}
              </h1>
              <p className="text-xs text-ash">{currentUser.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={logoutUser}
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-obsidian hover:bg-obsidian hover:text-ivory transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-obsidian flex items-center gap-2">
            <Package className="w-5 h-5 text-champagne" />
            <span>Order History</span>
          </h2>

          {loadingOrders ? (
            <p className="text-sm text-ash">Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-stone-300 bg-white p-12 text-center">
              <ShoppingBag className="mx-auto w-8 h-8 text-ash" />
              <p className="mt-3 font-display text-2xl font-semibold text-obsidian">
                No orders yet
              </p>
              <p className="mt-1 text-sm text-ash">
                Explore the interactive rail and place your first Wow Show order.
              </p>
              <Link
                to="/shop"
                className="mt-5 inline-block rounded-full bg-obsidian px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-ivory"
              >
                Shop Collection
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-obsidian">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-ash mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString()} • {order.items.length} item(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="rounded-full bg-alabaster px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-obsidian">
                      {order.status}
                    </span>
                    <span className="font-mono text-sm font-semibold text-obsidian">
                      {formatPrice(order.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
