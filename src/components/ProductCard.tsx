import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product, SizeCode } from '../types';
import { formatPrice, isSizeInStock } from '../utils/format';
import { GarmentDisplay } from './GarmentDisplay';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, index = 0 }) => {
  const { viewMode, addToCart, toggleWishlist, isWishlisted, setQuickViewProduct } = useStore();
  const [hovered, setHovered] = useState(false);

  const firstInStockSize =
    product.sizes.find((s) => isSizeInStock(product, s)) ?? product.sizes[0] ?? 'L';
  const [selectedSize, setSelectedSize] = useState<SizeCode>(firstInStockSize);
  const wishlisted = isWishlisted(product.id);

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.04, 0.28) }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative flex flex-col justify-between rounded-[24px] border border-stone-200/90 bg-white p-4 sm:p-5 transition-all duration-300 hover:-translate-y-1 hover:border-stone-300 hover:shadow-luxury"
      style={{ perspective: '1000px' }}
    >
      {/* Top badges & Wishlist button */}
      <div className="flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-1.5">
          {product.isNewArrival && (
            <span className="rounded-full bg-obsidian px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory">
              New
            </span>
          )}
          <span className="rounded-full border border-stone-200 bg-alabaster px-2.5 py-0.5 text-[9px] font-mono uppercase tracking-[0.14em] text-ash">
            {product.collection}
          </span>
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${
            wishlisted
              ? 'border-obsidian bg-obsidian text-ivory'
              : 'border-stone-200 bg-white text-obsidian hover:border-obsidian'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Garment Visual Stage */}
      <Link
        to={`/product/${product.slug}`}
        className="relative my-3 flex h-[265px] sm:h-[290px] w-full items-center justify-center rounded-2xl bg-gradient-to-b from-[#F7F6F2] to-[#EFEDE8] overflow-hidden"
      >
        <motion.div
          animate={{
            rotateY: hovered ? -8 : 0,
            rotateX: hovered ? 3 : 0,
            scale: hovered ? 1.04 : 1,
          }}
          transition={{ type: 'spring', stiffness: 250, damping: 20 }}
          className="h-full w-full flex items-center justify-center p-3"
        >
          <GarmentDisplay
            product={product}
            mode={viewMode}
            isHovered={hovered}
            className="h-full w-full"
            imageClassName="max-h-[225px] sm:max-h-[245px]"
          />
        </motion.div>

        {/* Quick View Overlay Action */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setQuickViewProduct(product);
          }}
          className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-obsidian shadow-md backdrop-blur-sm transition hover:bg-obsidian hover:text-ivory md:opacity-0 md:group-hover:opacity-100"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Quick View</span>
        </button>
      </Link>

      {/* Product Metadata */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-ash">
              {product.category}
            </p>
            <Link to={`/product/${product.slug}`}>
              <h3 className="mt-0.5 truncate text-sm sm:text-[15px] font-semibold text-obsidian hover:underline underline-offset-4">
                {product.name}
              </h3>
            </Link>
          </div>
          <div className="text-right shrink-0">
            <p className="font-mono text-sm font-semibold text-obsidian">
              {formatPrice(product.price)}
            </p>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <p className="font-mono text-[11px] text-ash line-through">
                {formatPrice(product.compareAtPrice)}
              </p>
            )}
          </div>
        </div>

        {/* Color Info & Available Sizes */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full border border-stone-300"
              style={{ backgroundColor: product.colorHex }}
            />
            <span className="text-[11px] text-ash">{product.color}</span>
          </div>

          <div className="flex items-center gap-1">
            {product.sizes.map((size) => {
              const inStock = isSizeInStock(product, size);
              const active = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  disabled={!inStock}
                  onClick={() => setSelectedSize(size)}
                  className={`h-6 min-w-[24px] rounded-md px-1 text-[10px] font-mono font-medium transition ${
                    !inStock
                      ? 'cursor-not-allowed text-stone-300 line-through'
                      : active
                      ? 'bg-obsidian text-ivory'
                      : 'bg-alabaster text-obsidian hover:bg-stone-200'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Add to Cart Button */}
        <div className="grid grid-cols-5 gap-2 pt-1">
          <button
            type="button"
            onClick={() => addToCart(product, selectedSize, 1)}
            className="col-span-4 inline-flex items-center justify-center gap-2 rounded-full bg-obsidian px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-ivory transition hover:bg-graphite active:scale-[0.98]"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add to Cart ({selectedSize})</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="col-span-1 inline-flex items-center justify-center rounded-full border border-stone-300 text-obsidian transition hover:border-obsidian hover:bg-alabaster"
            aria-label={`Quick view ${product.name}`}
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.article>
  );
};
