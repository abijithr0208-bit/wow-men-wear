import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Lock, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatPrice } from '../utils/format';

export const CheckoutPage: React.FC = () => {
  const { cart, cartSubtotal, shippingFee, cartTotal, placeOrder, currentUser } = useStore();
  const navigate = useNavigate();

  usePageMeta(
    'Checkout | Wow Show',
    'Complete your Wow Show order securely.'
  );

  const [form, setForm] = useState({
    customerName: currentUser?.fullName || '',
    customerEmail: currentUser?.email || '',
    customerPhone: currentUser?.phone || '',
    shippingAddress: '',
    city: currentUser?.city || '',
    state: '',
    postalCode: '',
    country: currentUser?.country || 'India',
    paymentMethod: 'UPI / QR Instant Pay',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (
      !form.customerName.trim() ||
      !form.customerEmail.trim() ||
      !form.customerPhone.trim() ||
      !form.shippingAddress.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.postalCode.trim()
    ) {
      setError('Please complete all required shipping fields.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await placeOrder(form);
      navigate('/order-confirmation');
    } catch {
      setError('Unable to place order right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-alabaster">
          <ShoppingBag className="w-7 h-7 text-ash" />
        </div>
        <h1 className="mt-4 font-display text-4xl font-semibold text-obsidian">
          Your bag is empty
        </h1>
        <p className="mt-2 text-sm text-ash">
          Add garments from the clothing rail or shop collection before checking out.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-full bg-obsidian px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="bg-ivory py-10 sm:py-14"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-ash hover:text-obsidian"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Continue Shopping</span>
        </Link>

        <h1 className="mt-4 font-display text-4xl sm:text-5xl font-semibold text-obsidian">
          Checkout
        </h1>

        <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Customer & Shipping Information */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-[24px] border border-stone-200 bg-white p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-obsidian">
                Customer Information
              </h2>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="Arjun Sharma"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                    Email Address *
                  </label>
                  <input
                    required
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                    placeholder="arjun@example.com"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.customerPhone}
                    onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                    Street Address / Apartment *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.shippingAddress}
                    onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                    placeholder="42 Indiranagar 100 Feet Rd"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                    City *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Bengaluru"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                    State *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    placeholder="Karnataka"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                    Postal Code *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    placeholder="560038"
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                    Country
                  </label>
                  <input
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="rounded-[24px] border border-stone-200 bg-white p-6 sm:p-8 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-obsidian">Payment Method</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  'UPI / QR Instant Pay',
                  'Credit / Debit Card',
                  'Cash on Delivery',
                ].map((method) => {
                  const active = form.paymentMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setForm({ ...form, paymentMethod: method })}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-left text-xs font-semibold transition ${
                        active
                          ? 'border-obsidian bg-obsidian text-ivory'
                          : 'border-stone-300 bg-alabaster text-obsidian hover:border-obsidian'
                      }`}
                    >
                      <span>{method}</span>
                      {active && <CheckCircle2 className="w-4 h-4 text-champagne shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Leave with security desk or call upon arrival..."
                  className="w-full rounded-xl border border-stone-300 px-4 py-2.5 text-sm focus:border-obsidian focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-28 rounded-[24px] border border-stone-200 bg-white p-6 sm:p-8 space-y-5 shadow-luxury">
              <h2 className="font-display text-2xl font-semibold text-obsidian">Order Summary</h2>

              <div className="max-h-72 overflow-y-auto space-y-3 pr-1">
                {cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="flex items-center gap-3.5 rounded-2xl bg-alabaster p-3"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-14 w-14 rounded-xl bg-white object-contain p-1"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-xs font-semibold text-obsidian">{item.name}</p>
                      <p className="text-[11px] font-mono text-ash">
                        Size {item.size} × {item.quantity}
                      </p>
                    </div>
                    <p className="font-mono text-xs font-semibold text-obsidian">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-stone-200 pt-4 text-sm">
                <div className="flex justify-between text-ash">
                  <span>Subtotal</span>
                  <span className="font-mono text-obsidian">{formatPrice(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between text-ash">
                  <span>Shipping</span>
                  <span className="font-mono text-obsidian">
                    {shippingFee === 0 ? 'Complimentary' : formatPrice(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-semibold text-obsidian">
                  <span>Total</span>
                  <span className="font-mono text-lg">{formatPrice(cartTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-obsidian py-4 text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-graphite disabled:opacity-50"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{submitting ? 'Confirming Order...' : `Place Order • ${formatPrice(cartTotal)}`}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </motion.div>
  );
};
