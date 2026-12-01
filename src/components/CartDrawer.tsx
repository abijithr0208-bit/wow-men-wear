import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    shippingFee,
    cartTotal,
  } = useStore();
  const navigate = useNavigate();

  const freeShippingThreshold = 1499;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - cartSubtotal);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-obsidian/50 backdrop-blur-sm"
          onClick={() => setIsCartOpen(false)}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="ml-auto flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stone-200 px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-obsidian" />
                <h2 className="font-display text-2xl font-semibold text-obsidian">Your Bag</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="rounded-full p-2 text-obsidian hover:bg-stone-200/70 transition"
                aria-label="Close shopping bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free shipping status */}
            <div className="border-b border-stone-200 bg-alabaster px-6 py-3">
              <div className="flex items-center gap-2 text-xs text-obsidian">
                <Truck className="w-4 h-4 text-champagne shrink-0" />
                {remainingForFreeShipping === 0 && cart.length > 0 ? (
                  <span>You&apos;ve unlocked complimentary Express Shipping.</span>
                ) : (
                  <span>
                    Add <strong>{formatPrice(remainingForFreeShipping)}</strong> more for Free
                    Shipping on selected orders.
                  </span>
                )}
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                <div
                  className="h-full bg-obsidian transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (cartSubtotal / freeShippingThreshold) * 100)}%`,
                  }}
                />
              </div>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-alabaster border border-stone-200">
                    <ShoppingBag className="w-7 h-7 text-ash" />
                  </div>
                  <p className="mt-4 font-display text-2xl font-semibold text-obsidian">
                    Your bag is empty
                  </p>
                  <p className="mt-1 text-sm text-ash max-w-xs">
                    Explore the interactive rail to discover your next statement tee.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCartOpen(false);
                      navigate('/shop');
                    }}
                    className="mt-6 rounded-full bg-obsidian px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivory"
                  >
                    Shop Collection
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-3.5"
                  >
                    <div className="h-24 w-20 shrink-0 rounded-xl bg-alabaster p-1.5 flex items-center justify-center">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-obsidian">
                            {item.name}
                          </h3>
                          <p className="text-[11px] font-mono uppercase tracking-wider text-ash mt-0.5">
                            Size: {item.size} • {item.color}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.size)}
                          className="text-ash hover:text-red-600 transition p-1"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-stone-300 bg-alabaster">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.size, item.quantity - 1)
                            }
                            className="p-1.5 text-obsidian hover:bg-stone-200 rounded-l-full"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 font-mono text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.size, item.quantity + 1)
                            }
                            className="p-1.5 text-obsidian hover:bg-stone-200 rounded-r-full"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <p className="font-mono text-sm font-semibold text-obsidian">
                          {formatPrice(item.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {cart.length > 0 && (
              <div className="border-t border-stone-200 bg-white px-6 py-5 space-y-4">
                <div className="space-y-1.5 text-sm">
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
                  <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-semibold text-obsidian">
                    <span>Estimated Total</span>
                    <span className="font-mono">{formatPrice(cartTotal)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/checkout');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-obsidian py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-graphite"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
