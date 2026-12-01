import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { HeroScene3D } from './HeroScene3D';

export const HeroSection: React.FC = () => {
  const { products } = useStore();
  const navigate = useNavigate();
  const { scrollY } = useScroll();
  const yParallax = useTransform(scrollY, [0, 500], [0, 42]);

  const featuredImages = products.slice(0, 3).map((p) => p.imageUrl);
  const centerProduct = products[1] ?? products[0];

  const scrollToShop = () => {
    const el = document.getElementById('shop-collection');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/shop');
    }
  };

  return (
    <section className="relative overflow-hidden border-b border-stone-200/80 bg-gradient-to-b from-ivory via-ivory to-alabaster/70">
      {/* Subtle architectural radial glow */}
      <div className="pointer-events-none absolute -top-24 right-0 h-[420px] w-[420px] rounded-full bg-champagne/10 blur-3xl" />

      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-4 sm:px-8 py-12 sm:py-16 lg:grid-cols-12 lg:py-20">
        {/* Editorial Copy Column */}
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 space-y-7"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full border border-stone-300/90 bg-white/80 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-obsidian backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-champagne" />
            <span>WOW MEN&apos;S WEAR — Season 2026</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl xl:text-[68px] font-semibold leading-[1.02] tracking-[-0.02em] text-obsidian">
            STYLE THAT SPEAKS WITHOUT WORDS.
          </h1>

          <p className="max-w-xl text-base sm:text-lg leading-relaxed text-ash font-light">
            Discover your next favourite look. Explore exclusive men&apos;s streetwear and graphic
            T-shirts.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={scrollToShop}
              className="group inline-flex items-center gap-3 rounded-full bg-obsidian px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-ivory shadow-luxury transition hover:bg-graphite active:scale-[0.98]"
            >
              <span>SHOP COLLECTION</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>

            <Link
              to="/new-arrivals"
              className="inline-flex items-center gap-3 rounded-full border border-obsidian/25 bg-white/70 px-7 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-obsidian transition hover:border-obsidian hover:bg-obsidian hover:text-ivory active:scale-[0.98]"
            >
              <span>EXPLORE NEW ARRIVALS</span>
            </Link>
          </div>

          {/* Minimalist Brand Metrics Strip */}
          <div className="grid grid-cols-3 gap-4 border-t border-stone-200 pt-7 max-w-lg">
            <div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-obsidian">
                {products.length}
              </p>
              <p className="text-[11px] uppercase tracking-[0.16em] text-ash mt-0.5">
                Curated Pieces
              </p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-obsidian">3D</p>
              <p className="text-[11px] uppercase tracking-[0.16em] text-ash mt-0.5">
                Interactive Rack
              </p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-obsidian">S–XXL</p>
              <p className="text-[11px] uppercase tracking-[0.16em] text-ash mt-0.5">
                Tailored Fits
              </p>
            </div>
          </div>
        </motion.div>

        {/* 3D Fashion Visual Column */}
        <motion.div
          style={{ y: yParallax }}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6"
        >
          <HeroScene3D
            featuredImages={featuredImages}
            onSelectCenter={() => {
              if (centerProduct) navigate(`/product/${centerProduct.slug}`);
            }}
          />
        </motion.div>
      </div>
    </section>
  );
};
