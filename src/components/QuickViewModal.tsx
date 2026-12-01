import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Heart, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { SizeCode } from '../types';
import { formatPrice, isSizeInStock } from '../utils/format';
import { GarmentDisplay } from './GarmentDisplay';

export const QuickViewModal: React.FC = () => {
  const {
    quickViewProduct,
    setQuickViewProduct,
    viewMode,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useStore();
  const navigate = useNavigate();
  const [size, setSize] = useState<SizeCode>('L');

  useEffect(() => {
    if (!quickViewProduct) return;
    const first =
      quickViewProduct.sizes.find((s) => isSizeInStock(quickViewProduct, s)) ??
      quickViewProduct.sizes[0] ??
      'L';
    setSize(first);
  }, [quickViewProduct]);

  return (
    <AnimatePresence>
      {quickViewProduct && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-sm"
          onClick={() => setQuickViewProduct(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-[28px] bg-ivory shadow-2xl md:grid-cols-2"
          >
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              className="absolute right-4 top-4 z-20 rounded-full bg-white/90 p-2 text-obsidian shadow hover:bg-obsidian hover:text-ivory transition"
              aria-label="Close quick view"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex h-[320px] md:h-auto items-center justify-center bg-[#F2F0EB] p-8">
              <GarmentDisplay
                product={quickViewProduct}
                mode={viewMode}
                isHovered
                className="h-full w-full"
                imageClassName="max-h-[300px]"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ash">
                  {quickViewProduct.category} • {quickViewProduct.collection}
                </p>
                <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-obsidian">
                  {quickViewProduct.name}
                </h3>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="font-mono text-xl font-semibold text-obsidian">
                    {formatPrice(quickViewProduct.price)}
                  </span>
                  {quickViewProduct.compareAtPrice &&
                    quickViewProduct.compareAtPrice > quickViewProduct.price && (
                      <span className="font-mono text-sm text-ash line-through">
                        {formatPrice(quickViewProduct.compareAtPrice)}
                      </span>
                    )}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-ash">
                  {quickViewProduct.description}
                </p>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-[0.14em] text-obsidian">
                      Select Size
                    </span>
                    <span className="text-ash">Color: {quickViewProduct.color}</span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {quickViewProduct.sizes.map((s) => {
                      const inStock = isSizeInStock(quickViewProduct, s);
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={!inStock}
                          onClick={() => setSize(s)}
                          className={`h-10 min-w-[44px] rounded-xl px-3 font-mono text-xs font-semibold transition ${
                            !inStock
                              ? 'cursor-not-allowed bg-stone-100 text-stone-300 line-through'
                              : size === s
                              ? 'bg-obsidian text-ivory'
                              : 'border border-stone-300 bg-white text-obsidian hover:border-obsidian'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(quickViewProduct, size, 1);
                      setQuickViewProduct(null);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-obsidian py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory hover:bg-graphite transition"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(quickViewProduct.id)}
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-full border transition ${
                      isWishlisted(quickViewProduct.id)
                        ? 'border-obsidian bg-obsidian text-ivory'
                        : 'border-stone-300 bg-white text-obsidian hover:border-obsidian'
                    }`}
                    aria-label="Toggle wishlist"
                  >
                    <Heart
                      className={`w-4 h-4 ${isWishlisted(quickViewProduct.id) ? 'fill-current' : ''}`}
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const slug = quickViewProduct.slug;
                    setQuickViewProduct(null);
                    navigate(`/product/${slug}`);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-stone-300 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-obsidian hover:border-obsidian transition"
                >
                  <span>View Full Product Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
