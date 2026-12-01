import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';

export const SearchModal: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, products } = useStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter((p) =>
      `${p.name} ${p.category} ${p.collection} ${p.color} ${p.description}`
        .toLowerCase()
        .includes(q)
    );
  }, [products, query]);

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-obsidian/55 px-4 pt-20 backdrop-blur-sm"
          onClick={() => setIsSearchOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-3xl border border-stone-200 bg-ivory shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-stone-200 px-5 py-4">
              <Search className="w-5 h-5 text-ash" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search anime jerseys, oversized tees, colors..."
                className="w-full bg-transparent text-sm text-obsidian placeholder:text-ash focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="rounded-full p-1.5 hover:bg-stone-200"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2">
              <p className="px-2 text-[10px] font-mono uppercase tracking-[0.2em] text-ash">
                {query ? `Matches (${matches.length})` : 'Featured Pieces'}
              </p>

              {matches.length === 0 ? (
                <p className="py-10 text-center text-sm text-ash">
                  No garments matched &ldquo;{query}&rdquo;.
                </p>
              ) : (
                matches.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      setIsSearchOpen(false);
                      navigate(`/product/${product.slug}`);
                    }}
                    className="flex w-full items-center gap-4 rounded-2xl p-2.5 text-left transition hover:bg-white"
                  >
                    <div className="h-14 w-14 shrink-0 rounded-xl bg-alabaster p-1.5 flex items-center justify-center">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-semibold text-obsidian">{product.name}</p>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-ash">
                        {product.category} • {product.color}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-semibold text-obsidian">
                        {formatPrice(product.price)}
                      </span>
                      <ArrowRight className="w-4 h-4 text-ash" />
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
