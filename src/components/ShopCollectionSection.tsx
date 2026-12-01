import React, { useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ALL_SIZES, type ProductFilters } from '../types';
import { ProductCard } from './ProductCard';
import { ViewModeToggle } from './ViewModeToggle';

interface ShopCollectionSectionProps {
  initialNewArrivalsOnly?: boolean;
  initialCollection?: string;
  heading?: string;
  subheading?: string;
}

const DEFAULT_FILTERS: ProductFilters = {
  search: '',
  category: 'All',
  size: 'All',
  color: 'All',
  priceRange: 'all',
  onlyNewArrivals: false,
  sortBy: 'featured',
};

export const ShopCollectionSection: React.FC<ShopCollectionSectionProps> = ({
  initialNewArrivalsOnly = false,
  initialCollection = 'All',
  heading = 'Shop Collection',
  subheading = 'Every piece from our studio catalog—filter by silhouette, size, palette, or price.',
}) => {
  const { products } = useStore();
  const [filters, setFilters] = useState<ProductFilters>({
    ...DEFAULT_FILTERS,
    onlyNewArrivals: initialNewArrivalsOnly,
  });
  const [selectedCollection, setSelectedCollection] = useState<string>(initialCollection);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const collections = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.collection)))],
    [products]
  );

  const colors = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.color)))],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (filters.onlyNewArrivals && !p.isNewArrival) return false;
      if (filters.category !== 'All' && p.category !== filters.category) return false;
      if (selectedCollection !== 'All' && p.collection !== selectedCollection) return false;
      if (filters.color !== 'All' && p.color !== filters.color) return false;
      if (
        filters.size !== 'All' &&
        (!p.sizes.includes(filters.size as ProductFilters['size'] & typeof p.sizes[number]) ||
          (p.stockBySize[filters.size as keyof typeof p.stockBySize] ?? 0) <= 0)
      ) {
        return false;
      }
      if (filters.priceRange === 'under-1500' && p.price >= 1500) return false;
      if (filters.priceRange === '1500-2000' && (p.price < 1500 || p.price > 2000)) return false;
      if (filters.priceRange === 'above-2000' && p.price <= 2000) return false;

      if (filters.search.trim()) {
        const q = filters.search.trim().toLowerCase();
        const hay = `${p.name} ${p.category} ${p.collection} ${p.color} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filters.sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (filters.sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (filters.sortBy === 'newest') {
      return [...list].sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    }
    return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [filters, products, selectedCollection]);

  const resetFilters = () => {
    setFilters({ ...DEFAULT_FILTERS, onlyNewArrivals: initialNewArrivalsOnly });
    setSelectedCollection(initialCollection);
  };

  return (
    <section id="shop-collection" className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 sm:py-20">
      {/* Header Row */}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-ash">
            WOW MEN&apos;S WEAR ARCHIVE
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-obsidian">
            {heading}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-ash">{subheading}</p>
        </div>

        <ViewModeToggle />
      </div>

      {/* Category & Collection Pills */}
      <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-stone-200 pb-5">
        {categories.map((cat) => {
          const active = filters.category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, category: cat }))}
              className={`rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] transition ${
                active
                  ? 'bg-obsidian text-ivory'
                  : 'border border-stone-300 bg-white text-obsidian hover:border-obsidian'
              }`}
            >
              {cat}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setFilters((f) => ({ ...f, onlyNewArrivals: !f.onlyNewArrivals }))}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] transition ${
            filters.onlyNewArrivals
              ? 'bg-champagne text-obsidian font-semibold'
              : 'border border-stone-300 bg-white text-obsidian hover:border-obsidian'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>New Arrivals</span>
        </button>
      </div>

      {/* Detailed Filter Controls */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 items-center">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-ash">
          <SlidersHorizontal className="w-4 h-4 text-obsidian" />
          <span>{filteredProducts.length} Pieces</span>
        </div>

        {/* Collection */}
        <select
          aria-label="Filter by collection"
          value={selectedCollection}
          onChange={(e) => setSelectedCollection(e.target.value)}
          className="rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-medium text-obsidian focus:border-obsidian focus:outline-none"
        >
          {collections.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'Collection: All' : c}
            </option>
          ))}
        </select>

        {/* Price */}
        <select
          aria-label="Filter by price"
          value={filters.priceRange}
          onChange={(e) =>
            setFilters((f) => ({
              ...f,
              priceRange: e.target.value as ProductFilters['priceRange'],
            }))
          }
          className="rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-medium text-obsidian focus:border-obsidian focus:outline-none"
        >
          <option value="all">Price: All</option>
          <option value="under-1500">Under ₹1,500</option>
          <option value="1500-2000">₹1,500 – ₹2,000</option>
          <option value="above-2000">Above ₹2,000</option>
        </select>

        {/* Size */}
        <select
          aria-label="Filter by size"
          value={filters.size}
          onChange={(e) => setFilters((f) => ({ ...f, size: e.target.value }))}
          className="rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-medium text-obsidian focus:border-obsidian focus:outline-none"
        >
          <option value="All">Size: All</option>
          {ALL_SIZES.map((s) => (
            <option key={s} value={s}>
              Size: {s}
            </option>
          ))}
        </select>

        {/* Color */}
        <select
          aria-label="Filter by color"
          value={filters.color}
          onChange={(e) => setFilters((f) => ({ ...f, color: e.target.value }))}
          className="rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-medium text-obsidian focus:border-obsidian focus:outline-none"
        >
          {colors.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'Color: All' : `Color: ${c}`}
            </option>
          ))}
        </select>

        {/* Sort + Reset */}
        <div className="flex items-center gap-2">
          <select
            aria-label="Sort products"
            value={filters.sortBy}
            onChange={(e) =>
              setFilters((f) => ({ ...f, sortBy: e.target.value as ProductFilters['sortBy'] }))
            }
            className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-medium text-obsidian focus:border-obsidian focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-white text-obsidian hover:bg-alabaster"
            title="Reset all filters"
            aria-label="Reset all filters"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-dashed border-stone-300 bg-alabaster/60 p-12 text-center">
          <p className="font-display text-2xl font-semibold text-obsidian">
            No matching pieces found
          </p>
          <p className="mt-2 text-sm text-ash">
            Try clearing a size, color, or price filter to view the full catalog.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-ivory"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>
      )}
    </section>
  );
};
