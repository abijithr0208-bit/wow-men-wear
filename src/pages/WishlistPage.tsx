import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';

export const WishlistPage: React.FC = () => {
  const { products, wishlist } = useStore();

  usePageMeta(
    "Wishlist | WOW MEN'S WEAR",
    "Your saved men's streetwear and graphic T-shirts from WOW MEN'S WEAR."
  );

  const savedProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="min-h-[75vh] bg-ivory py-12 sm:py-16"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-ash">
          Personal Edit
        </p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-obsidian">
          Saved Wishlist ({savedProducts.length})
        </h1>

        {savedProducts.length === 0 ? (
          <div className="mt-12 rounded-[28px] border border-dashed border-stone-300 bg-white p-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-alabaster">
              <Heart className="w-6 h-6 text-ash" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-obsidian">
              No saved pieces yet
            </h2>
            <p className="mt-2 text-sm text-ash">
              Tap the heart icon on any garment to curate your personal wardrobe.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-block rounded-full bg-obsidian px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivory"
            >
              Explore Shop
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {savedProducts.map((product, idx) => (
              <ProductCard key={product.id} product={product} index={idx} />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};
