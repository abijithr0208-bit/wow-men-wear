import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { HeroSection } from '../components/HeroSection';
import { InteractiveClothingRail } from '../components/InteractiveClothingRail';
import { ShopCollectionSection } from '../components/ShopCollectionSection';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';

export const HomePage: React.FC = () => {
  const { siteContent } = useStore();

  usePageMeta(
    'Wow Show | Wear Your Style. Own Your Attitude.',
    "Discover Wow Show — luxury men's streetwear, oversized graphic T-shirts, and anime-inspired jerseys on an interactive 3D clothing rail."
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      <HeroSection />

      <InteractiveClothingRail />

      {/* Minimal Luxury Brand Statement Strip */}
      <section className="border-b border-stone-200 bg-obsidian text-ivory">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 sm:px-8 py-12 md:grid-cols-12 md:items-center">
          <div className="md:col-span-8">
            <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-champagne">
              {siteContent.brandTagline}
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-4xl font-semibold tracking-tight">
              {siteContent.brandStatement}
            </h2>
          </div>
          <div className="md:col-span-4 flex md:justify-end">
            <Link
              to="/collections"
              className="inline-flex items-center gap-2.5 rounded-full border border-white/25 px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ivory hover:bg-ivory hover:text-obsidian transition"
            >
              <span>Explore Capsules</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <ShopCollectionSection />
    </motion.div>
  );
};
