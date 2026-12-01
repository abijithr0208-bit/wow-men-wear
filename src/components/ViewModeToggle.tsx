import React from 'react';
import { motion } from 'framer-motion';
import { Shirt, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ViewModeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { viewMode, setViewMode } = useStore();

  return (
    <div
      className={`inline-flex items-center rounded-full border border-stone-300 bg-alabaster p-1 shadow-inner ${className}`}
      role="group"
      aria-label="Garment display mode"
    >
      <button
        type="button"
        onClick={() => setViewMode('hangers')}
        className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors ${
          viewMode === 'hangers' ? 'text-ivory' : 'text-ash hover:text-obsidian'
        }`}
      >
        {viewMode === 'hangers' && (
          <motion.span
            layoutId="view-mode-pill"
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="absolute inset-0 rounded-full bg-obsidian shadow-sm"
          />
        )}
        <Shirt className="relative z-10 w-3.5 h-3.5" />
        <span className="relative z-10">On Hangers</span>
      </button>

      <button
        type="button"
        onClick={() => setViewMode('models')}
        className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors ${
          viewMode === 'models' ? 'text-ivory' : 'text-ash hover:text-obsidian'
        }`}
      >
        {viewMode === 'models' && (
          <motion.span
            layoutId="view-mode-pill"
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="absolute inset-0 rounded-full bg-obsidian shadow-sm"
          />
        )}
        <User className="relative z-10 w-3.5 h-3.5" />
        <span className="relative z-10">On Models</span>
      </button>
    </div>
  );
};
