import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
} from 'lucide-react';
import { GarmentDisplay } from '../components/GarmentDisplay';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';
import type { SizeCode, ViewMode } from '../types';
import { formatPrice, isSizeInStock } from '../utils/format';

export const ProductDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { products, addToCart, toggleWishlist, isWishlisted, viewMode } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug) ?? products[0],
    [products, slug]
  );

  const [displayMode, setDisplayMode] = useState<ViewMode>(viewMode);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<SizeCode>('L');
  const [quantity, setQuantity] = useState(1);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  usePageMeta(
    product ? `${product.name} | WOW MEN'S WEAR` : "Product | WOW MEN'S WEAR",
    product?.description || "Exclusive men's streetwear from WOW MEN'S WEAR."
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setSelectedImageIdx(0);
    setQuantity(1);
    if (product) {
      const firstAvail = product.sizes.find((s) => isSizeInStock(product, s)) ?? product.sizes[0] ?? 'L';
      setSelectedSize(firstAvail);
    }
  }, [product]);

  useEffect(() => {
    setDisplayMode(viewMode);
  }, [viewMode]);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold">Product not found</h1>
        <Link to="/shop" className="mt-4 inline-block underline">
          Return to Shop
        </Link>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const stockForSelected = product.stockBySize[selectedSize] ?? 0;

  const related = useMemo(
    () =>
      products
        .filter((p) => p.id !== product.id && (p.category === product.category || p.collection === product.collection))
        .slice(0, 4),
    [product, products]
  );

  const galleryViews = useMemo(() => {
    const views: Array<{ label: string; mode: ViewMode; src: string }> = [
      { label: 'On Hanger', mode: 'hangers', src: product.imageUrl },
      {
        label: 'On Model',
        mode: 'models',
        src: product.modelImageUrl || product.imageUrl,
      },
    ];
    product.secondaryImages
      .filter((img) => img && img !== product.imageUrl && img !== product.modelImageUrl)
      .forEach((img, idx) => {
        views.push({ label: `View ${idx + 2}`, mode: 'hangers', src: img });
      });
    return views;
  }, [product]);

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 12, ry: nx * 16 });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="bg-ivory"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8 sm:py-12">
        {/* Breadcrumb */}
        <div className="flex items-center justify-between gap-4 pb-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-ash hover:text-obsidian transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-ash">
            <Link to="/" className="hover:text-obsidian">
              Home
            </Link>{' '}
            /{' '}
            <Link to="/shop" className="hover:text-obsidian">
              Shop
            </Link>{' '}
            / <span className="text-obsidian">{product.name}</span>
          </div>
        </div>

        {/* Main Split Layout */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left: Interactive 3D Product Visual & Views */}
          <div className="lg:col-span-7 space-y-4">
            <div
              onMouseMove={handleStageMove}
              onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
              className="relative flex h-[430px] sm:h-[560px] w-full items-center justify-center rounded-[32px] border border-stone-200 bg-gradient-to-b from-[#F4F2ED] to-[#EAE6DE] p-6 sm:p-10 overflow-hidden"
              style={{ perspective: '1200px' }}
            >
              {/* Mode indicator pill */}
              <div className="absolute left-6 top-6 z-20 flex items-center gap-2 rounded-full bg-white/85 px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-[0.2em] text-obsidian backdrop-blur">
                <span>{displayMode === 'hangers' ? 'Hanger Studio View' : 'Model Fit View'}</span>
              </div>

              <motion.div
                animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
                transition={{ type: 'spring', stiffness: 180, damping: 18 }}
                className="h-full w-full flex items-center justify-center"
              >
                {selectedImageIdx >= 2 ? (
                  <img
                    src={galleryViews[selectedImageIdx]?.src || product.imageUrl}
                    alt={product.name}
                    className="max-h-[440px] w-full object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.25)]"
                  />
                ) : (
                  <GarmentDisplay
                    product={product}
                    mode={displayMode}
                    showHangingTag={displayMode === 'hangers'}
                    isHovered={Math.abs(tilt.ry) > 1}
                    className="h-full w-full max-w-[440px]"
                    imageClassName="max-h-[400px]"
                  />
                )}
              </motion.div>
            </div>

            {/* Multiple Views Thumbnail Strip */}
            <div className="flex flex-wrap items-center gap-3">
              {galleryViews.map((view, idx) => {
                const active = selectedImageIdx === idx;
                return (
                  <button
                    key={`${view.label}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedImageIdx(idx);
                      setDisplayMode(view.mode);
                    }}
                    className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? 'border-obsidian bg-obsidian text-ivory'
                        : 'border-stone-300 bg-white text-obsidian hover:border-obsidian'
                    }`}
                  >
                    <img
                      src={view.src}
                      alt={view.label}
                      className="h-10 w-10 rounded-lg bg-alabaster object-contain p-1"
                    />
                    <span className="text-[11px] font-mono uppercase tracking-[0.14em]">
                      {view.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Product Info & Purchase Controls */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-obsidian px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] text-ivory">
                  {product.category}
                </span>
                <span className="rounded-full border border-stone-300 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] text-ash">
                  {product.collection}
                </span>
                {product.isNewArrival && (
                  <span className="rounded-full bg-champagne/30 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] text-obsidian">
                    New Arrival
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.08] text-obsidian">
                  {product.name}
                </h1>
                <div className="mt-3 flex items-baseline gap-3">
                  <span className="font-mono text-2xl sm:text-3xl font-semibold text-obsidian">
                    {formatPrice(product.price)}
                  </span>
                  {product.compareAtPrice && product.compareAtPrice > product.price && (
                    <span className="font-mono text-base text-ash line-through">
                      {formatPrice(product.compareAtPrice)}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-sm sm:text-base leading-relaxed text-ash">{product.description}</p>

              {/* Color Information */}
              <div className="flex items-center gap-3 border-y border-stone-200 py-3.5 text-sm">
                <span className="text-xs font-mono uppercase tracking-[0.16em] text-ash">
                  Colorway:
                </span>
                <span
                  className="h-4 w-4 rounded-full border border-stone-300"
                  style={{ backgroundColor: product.colorHex }}
                />
                <span className="font-medium text-obsidian">{product.color}</span>
              </div>

              {/* Size Selection: S, M, L, XL, XXL */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-[0.16em] text-obsidian">
                    Select Size
                  </span>
                  <span className="font-mono text-ash">
                    {stockForSelected > 0
                      ? `${stockForSelected} left in ${selectedSize}`
                      : 'Out of stock'}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2.5">
                  {(['S', 'M', 'L', 'XL', 'XXL'] as SizeCode[]).map((size) => {
                    const available = product.sizes.includes(size) && isSizeInStock(product, size);
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={!available}
                        onClick={() => setSelectedSize(size)}
                        className={`h-12 rounded-xl font-mono text-sm font-semibold transition ${
                          !available
                            ? 'cursor-not-allowed border border-stone-200 bg-stone-100 text-stone-300 line-through'
                            : active
                            ? 'bg-obsidian text-ivory shadow-md'
                            : 'border border-stone-300 bg-white text-obsidian hover:border-obsidian'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="flex items-center gap-4">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-obsidian">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-full border border-stone-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-obsidian hover:bg-alabaster rounded-l-full"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="min-w-[40px] text-center font-mono text-sm font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, stockForSelected), q + 1))
                    }
                    className="p-2.5 text-obsidian hover:bg-alabaster rounded-r-full"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Primary CTA Buttons */}
              <div className="space-y-3 pt-2">
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={stockForSelected <= 0}
                    onClick={() => addToCart(product, selectedSize, quantity)}
                    className="flex-1 inline-flex items-center justify-center gap-2.5 rounded-full bg-obsidian py-4 text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-graphite disabled:opacity-40"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    className={`inline-flex h-13 w-13 shrink-0 items-center justify-center rounded-full border px-4 transition ${
                      wishlisted
                        ? 'border-obsidian bg-obsidian text-ivory'
                        : 'border-stone-300 bg-white text-obsidian hover:border-obsidian'
                    }`}
                    aria-label="Toggle wishlist"
                  >
                    <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={stockForSelected <= 0}
                  onClick={() => {
                    addToCart(product, selectedSize, quantity);
                    navigate('/checkout');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-obsidian bg-champagne/25 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-obsidian transition hover:bg-obsidian hover:text-ivory disabled:opacity-40"
                >
                  <Zap className="w-4 h-4" />
                  <span>Buy Now</span>
                </button>
              </div>
            </div>

            {/* Delivery Information Card */}
            <div className="rounded-3xl border border-stone-200 bg-white p-5 space-y-3">
              <h2 className="text-xs font-mono uppercase tracking-[0.18em] text-obsidian">
                Delivery Information
              </h2>
              <div className="space-y-2.5 text-xs text-ash">
                <div className="flex items-start gap-2.5">
                  <Truck className="w-4 h-4 text-obsidian shrink-0 mt-0.5" />
                  <span>
                    Complimentary express shipping on orders ₹1,499 and above. Dispatched within
                    24–48 hours.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <RefreshCw className="w-4 h-4 text-obsidian shrink-0 mt-0.5" />
                  <span>7-day hassle-free size exchange on unworn garments with tags intact.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-obsidian shrink-0 mt-0.5" />
                  <span>Authentic WOW MEN&apos;S WEAR release — quality inspected before dispatch.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-obsidian shrink-0 mt-0.5" />
                  <span>Secure UPI, Cards, and Cash on Delivery available at checkout.</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-20 border-t border-stone-200 pt-14">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-ash">
                  Pair With Your Drop
                </p>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-obsidian">
                  Related Pieces
                </h2>
              </div>
              <Link
                to="/shop"
                className="text-xs font-mono uppercase tracking-[0.18em] text-obsidian underline underline-offset-4"
              >
                View All
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item, idx) => (
                <ProductCard key={item.id} product={item} index={idx} />
              ))}
            </div>
          </section>
        )}
      </div>
    </motion.div>
  );
};
