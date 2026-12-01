import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Eye, Pause, Play } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';
import { GarmentDisplay } from './GarmentDisplay';
import { ViewModeToggle } from './ViewModeToggle';

export const InteractiveClothingRail: React.FC = () => {
  const { products, viewMode, setQuickViewProduct } = useStore();
  const navigate = useNavigate();

  const railProducts = products.filter((p) => p.isFeaturedRail);
  const trackItems = railProducts.length > 0 ? railProducts : products;

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isAutoGlide, setIsAutoGlide] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ startX: 0, scrollLeft: 0, moved: false });

  // Smooth continuous left-to-right / horizontal rack glide
  useEffect(() => {
    if (!isAutoGlide || hoveredId || isDragging) return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(48, now - lastTime);
      lastTime = now;
      const el = scrollerRef.current;
      if (el) {
        el.scrollLeft += dt * 0.045;
        // Loop smoothly at half-width (since we render 2x duplicated items for infinite feel)
        const half = el.scrollWidth / 2;
        if (half > 0 && el.scrollLeft >= half) {
          el.scrollLeft -= half;
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isAutoGlide, hoveredId, isDragging]);

  const nudgeRail = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const offset = direction === 'right' ? 340 : -340;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el) return;
    setIsDragging(true);
    dragState.current = {
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !scrollerRef.current) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 5) dragState.current.moved = true;
    scrollerRef.current.scrollLeft = dragState.current.scrollLeft - dx;
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const duplicatedItems = [...trackItems, ...trackItems];

  return (
    <section
      id="interactive-rail"
      className="relative overflow-hidden border-b border-stone-200/80 bg-[#F4F2ED] py-14 sm:py-20"
    >
      {/* Section Header */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-ash">
              Interactive Garment Rack
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-obsidian">
              Browse the Rail
            </h2>
            <p className="mt-2 max-w-xl text-sm text-ash">
              Glide across the studio rack, hover to rotate any piece in 3D, or switch seamlessly
              between hanging garments and studio model silhouettes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ViewModeToggle />

            <div className="flex items-center gap-1.5 rounded-full border border-stone-300 bg-white/80 p-1">
              <button
                type="button"
                onClick={() => setIsAutoGlide((v) => !v)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-obsidian hover:bg-stone-200/70 transition"
                aria-label={isAutoGlide ? 'Pause rail motion' : 'Play rail motion'}
                title={isAutoGlide ? 'Pause glide' : 'Resume glide'}
              >
                {isAutoGlide ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => nudgeRail('left')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-obsidian hover:bg-stone-200/70 transition"
                aria-label="Slide rail left"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => nudgeRail('right')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-obsidian hover:bg-stone-200/70 transition"
                aria-label="Slide rail right"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Architectural Studio Clothing Rack Stage */}
      <div className="relative mt-10 sm:mt-12">
        {/* Left & Right studio wall stanchions / fades */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-30 w-10 sm:w-20 bg-gradient-to-r from-[#F4F2ED] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-30 w-10 sm:w-20 bg-gradient-to-l from-[#F4F2ED] to-transparent" />

        {/* Realistic Brushed Steel Clothing Rail Bar (visible in On Hangers mode, subtle architectural bar in On Models) */}
        <div
          className={`pointer-events-none absolute left-0 right-0 z-20 transition-opacity duration-500 ${
            viewMode === 'hangers' ? 'top-[22px] opacity-100' : 'top-[14px] opacity-25'
          }`}
        >
          <div className="rail-rod h-[10px] w-full" />
        </div>

        {/* Horizontal Interactive Track */}
        <div
          ref={scrollerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`no-scrollbar relative flex items-start gap-6 sm:gap-10 overflow-x-auto px-8 sm:px-20 pt-3 pb-10 select-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{ perspective: '1200px' }}
        >
          {duplicatedItems.map((product, index) => {
            const key = `${product.id}-${index}`;
            const isHovered = hoveredId === key;

            return (
              <motion.article
                key={key}
                onMouseEnter={() => setHoveredId(key)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => {
                  if (!dragState.current.moved) {
                    navigate(`/product/${product.slug}`);
                  }
                }}
                animate={{
                  rotateY: isHovered ? -11 : 0,
                  rotateX: isHovered ? 4 : 0,
                  scale: isHovered ? 1.06 : 1,
                  z: isHovered ? 40 : 0,
                }}
                transition={{ type: 'spring', stiffness: 240, damping: 20 }}
                style={{ transformStyle: 'preserve-3d' }}
                className="group relative flex w-[230px] sm:w-[265px] shrink-0 flex-col items-center cursor-pointer pt-1"
              >
                {/* Garment (On Hangers with Hanging Price Tag OR On Models) */}
                <div className="relative h-[310px] sm:h-[340px] w-full flex items-start justify-center">
                  <GarmentDisplay
                    product={product}
                    mode={viewMode}
                    showHangingTag={viewMode === 'hangers'}
                    isHovered={isHovered}
                    className="h-full w-full"
                    imageClassName="max-h-[275px] sm:max-h-[300px]"
                  />

                  {/* Quick View pill on hover */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setQuickViewProduct(product);
                    }}
                    className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 rounded-full bg-obsidian/90 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory opacity-0 backdrop-blur-md transition-all duration-300 group-hover:opacity-100 hover:bg-obsidian"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Quick View</span>
                  </button>
                </div>

                {/* Natural Ground Shadow under each hanging piece */}
                <motion.div
                  animate={{
                    scaleX: isHovered ? 1.18 : 0.92,
                    opacity: isHovered ? 0.32 : 0.16,
                  }}
                  transition={{ duration: 0.35 }}
                  className="mt-1 h-3 w-[68%] rounded-full bg-obsidian/40 blur-md"
                />

                {/* Minimal Product Name & Price Tag Beneath */}
                <div className="mt-4 w-full text-center px-2">
                  <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ash">
                    {product.category}
                  </p>
                  <h3 className="mt-1 truncate font-sans text-sm font-semibold text-obsidian group-hover:underline underline-offset-4">
                    {product.name}
                  </h3>
                  <div className="mt-1 flex items-center justify-center gap-2">
                    <span className="font-mono text-sm font-semibold text-obsidian">
                      {formatPrice(product.price)}
                    </span>
                    {product.compareAtPrice && product.compareAtPrice > product.price && (
                      <span className="font-mono text-xs text-ash line-through">
                        {formatPrice(product.compareAtPrice)}
                      </span>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
