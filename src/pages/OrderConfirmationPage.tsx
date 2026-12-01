import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Package } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatPrice } from '../utils/format';

export const OrderConfirmationPage: React.FC = () => {
  const { lastOrder } = useStore();

  usePageMeta(
    "Order Confirmed | WOW MEN'S WEAR",
    "Thank you for shopping with WOW MEN'S WEAR."
  );

  if (!lastOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-4xl font-semibold text-obsidian">No recent order found</h1>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-full bg-obsidian px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory"
        >
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-ivory py-14 sm:py-20"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-8">
        <div className="rounded-[32px] border border-stone-200 bg-white p-8 sm:p-12 shadow-luxury">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="w-8 h-8" />
            <span className="text-xs font-mono uppercase tracking-[0.22em]">
              Order Confirmed
            </span>
          </div>

          <h1 className="mt-4 font-display text-4xl sm:text-5xl font-semibold text-obsidian">
            Thank you, {lastOrder.customerName}.
          </h1>
          <p className="mt-2 text-sm text-ash">
            Your order <strong className="font-mono text-obsidian">{lastOrder.orderNumber}</strong>{' '}
            has been received and is queued for studio dispatch.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-6 rounded-2xl bg-alabaster p-5 sm:grid-cols-2 text-xs">
            <div>
              <p className="font-mono uppercase tracking-[0.16em] text-ash">Shipping To</p>
              <p className="mt-1.5 font-semibold text-obsidian">{lastOrder.customerName}</p>
              <p className="text-ash">{lastOrder.shippingAddress}</p>
              <p className="text-ash">
                {lastOrder.city}, {lastOrder.state} {lastOrder.postalCode}
              </p>
              <p className="text-ash">{lastOrder.country}</p>
            </div>
            <div>
              <p className="font-mono uppercase tracking-[0.16em] text-ash">Payment &amp; Status</p>
              <p className="mt-1.5 font-semibold text-obsidian">{lastOrder.paymentMethod}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-obsidian">
                <Package className="w-3 h-3 text-champagne" />
                <span>{lastOrder.status}</span>
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-[0.18em] text-ash">
              Items Ordered
            </h2>
            {lastOrder.items.map((item, idx) => (
              <div
                key={`${item.productId}-${item.size}-${idx}`}
                className="flex items-center gap-4 border-b border-stone-200 pb-3"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-14 w-14 rounded-xl bg-alabaster object-contain p-1"
                />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-obsidian">{item.name}</p>
                  <p className="text-xs font-mono text-ash">
                    Size {item.size} • Qty {item.quantity}
                  </p>
                </div>
                <p className="font-mono text-sm font-semibold text-obsidian">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between text-base font-semibold text-obsidian">
            <span>Total Paid</span>
            <span className="font-mono text-xl">{formatPrice(lastOrder.total)}</span>
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-obsidian px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory hover:bg-graphite transition"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center rounded-full border border-stone-300 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-obsidian hover:border-obsidian transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
