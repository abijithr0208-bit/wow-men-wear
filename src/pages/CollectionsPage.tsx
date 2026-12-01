import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ShopCollectionSection } from '../components/ShopCollectionSection';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';

export const CollectionsPage: React.FC = () => {
  const { products } = useStore();
  const [activeCollection, setActiveCollection] = useState<string>('All');

  usePageMeta(
    "Collections | WOW MEN'S WEAR",
    "Explore curated capsule collections by WOW MEN'S WEAR including Grand Line Archive, Artisan Atelier, Web-Slinger Capsule, and Apex Motorsport."
  );

  const capsules = useMemo(() => {
    const map = new Map<string, typeof products>();
    for (const product of products) {
      const list = map.get(product.collection) ?? [];
      list.push(product);
      map.set(product.collection, list);
    }
    return Array.from(map.entries());
  }, [products]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="min-h-[75vh] bg-ivory"
    >
      <section className="border-b border-stone-200 bg-alabaster/70 py-14 sm:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-ash">
            Curated Capsules
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-6xl font-semibold text-obsidian">
            Signature Collections
          </h1>
          <p className="mt-3 max-w-xl text-sm text-ash">
            Select any capsule below to filter the studio grid, or view every piece together.
          </p>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {capsules.map(([collectionName, items]) => {
              const selected = activeCollection === collectionName;
              const preview = items[0];
              return (
                <button
                  key={collectionName}
                  type="button"
                  onClick={() =>
                    setActiveCollection(selected ? 'All' : collectionName)
                  }
                  className={`group flex flex-col justify-between rounded-[24px] border p-5 text-left transition ${
                    selected
                      ? 'border-obsidian bg-obsidian text-ivory shadow-luxury'
                      : 'border-stone-200 bg-white text-obsidian hover:border-obsidian'
                  }`}
                >
                  <div className="flex h-44 items-center justify-center rounded-2xl bg-alabaster p-3">
                    {preview && (
                      <img
                        src={preview.imageUrl}
                        alt={collectionName}
                        className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="mt-4">
                    <p
                      className={`text-[10px] font-mono uppercase tracking-[0.2em] ${
                        selected ? 'text-champagne' : 'text-ash'
                      }`}
                    >
                      {items.length} {items.length === 1 ? 'Piece' : 'Pieces'}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold">
                      {collectionName}
                    </h2>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <ShopCollectionSection
        key={activeCollection}
        initialCollection={activeCollection}
        heading={activeCollection === 'All' ? 'All Capsule Pieces' : activeCollection}
      />
    </motion.div>
  );
};
