import React from 'react';
import { motion } from 'framer-motion';
import type { Product, ViewMode } from '../types';

interface GarmentDisplayProps {
  product: Product;
  mode: ViewMode;
  showHangingTag?: boolean;
  isHovered?: boolean;
  className?: string;
  imageClassName?: string;
}

/**
 * Renders the user's exact extracted garment PNG either:
 * 1) ON HANGERS — suspended from a brushed-steel hook & matte-ebony sculpted hanger with optional paper price tag
 * 2) ON MODELS  — layered authentically onto a studio male fashion silhouette (or custom uploaded model photo)
 *    while preserving 100% of the garment's original print, colors, and silhouette.
 */
export const GarmentDisplay: React.FC<GarmentDisplayProps> = ({
  product,
  mode,
  showHangingTag = false,
  isHovered = false,
  className = '',
  imageClassName = '',
}) => {
  const collarDrop = product.collarOffset ?? 8;

  if (mode === 'models') {
    if (product.modelImageUrl) {
      return (
        <div className={`relative flex items-center justify-center select-none ${className}`}>
          <img
            src={product.modelImageUrl}
            alt={`${product.name} worn by model`}
            loading="lazy"
            className={`w-full h-full object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.22)] ${imageClassName}`}
          />
        </div>
      );
    }

    return (
      <div className={`relative flex items-center justify-center select-none ${className}`}>
        <div className="relative w-full h-full flex items-center justify-center">
          {/* Studio editorial male model silhouette behind & below the authentic garment */}
          <svg
            viewBox="0 0 320 440"
            className="w-full h-full max-h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`skin-${product.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D7A98C" />
                <stop offset="55%" stopColor="#C89677" />
                <stop offset="100%" stopColor="#B68264" />
              </linearGradient>
              <linearGradient id={`pant-${product.id}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#262629" />
                <stop offset="50%" stopColor="#161618" />
                <stop offset="100%" stopColor="#0C0C0E" />
              </linearGradient>
              <radialGradient id={`floor-${product.id}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(10,10,10,0.24)" />
                <stop offset="100%" stopColor="rgba(10,10,10,0)" />
              </radialGradient>
            </defs>

            {/* Ground studio shadow */}
            <ellipse cx="160" cy="422" rx="88" ry="12" fill={`url(#floor-${product.id})`} />

            {/* Tailored black streetwear trousers */}
            <path
              d="M104 265 L216 265 L228 416 L173 416 L160 326 L147 416 L92 416 Z"
              fill={`url(#pant-${product.id})`}
            />
            <path d="M160 272 L160 326" stroke="#36363A" strokeWidth="1.5" opacity="0.6" />
            <path d="M126 270 L120 412" stroke="#2D2D31" strokeWidth="1.2" opacity="0.55" />
            <path d="M194 270 L200 412" stroke="#2D2D31" strokeWidth="1.2" opacity="0.55" />

            {/* Studio male neck, jawline & collarbone */}
            <path
              d="M138 22 C138 10 182 10 182 22 L184 56 C184 68 175 74 160 76 C145 74 136 68 136 56 Z"
              fill={`url(#skin-${product.id})`}
            />
            {/* Jaw shadow & minimalist beard line */}
            <path
              d="M140 30 Q160 46 180 30 L180 42 Q160 56 140 42 Z"
              fill="#996B52"
              opacity="0.35"
            />
            {/* Neck / trapezius shoulders */}
            <path
              d="M139 58 L98 86 L222 86 L181 58 Z"
              fill={`url(#skin-${product.id})`}
            />
            {/* Subtle silver chain */}
            <path
              d="M142 68 Q160 88 178 68"
              fill="none"
              stroke="#E5E5E5"
              strokeWidth="1.8"
              opacity="0.85"
            />

            {/* Left & Right arms emerging cleanly beneath short sleeves */}
            <path
              d="M78 142 L56 244 L73 288 L88 286 L82 242 L98 160 Z"
              fill={`url(#skin-${product.id})`}
            />
            <path
              d="M242 142 L264 244 L247 288 L232 286 L238 242 L222 160 Z"
              fill={`url(#skin-${product.id})`}
            />
            {/* Matte watch accent on left wrist */}
            <rect x="234" y="256" width="14" height="7" rx="2" fill="#171717" />
          </svg>

          {/* Exact untouched garment PNG positioned over torso */}
          <motion.img
            src={product.imageUrl}
            alt={`${product.name} on studio male model`}
            loading="lazy"
            animate={{
              scale: isHovered ? 1.04 : 1,
              y: isHovered ? -4 : 0,
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            style={{ top: '16%', height: '57%' }}
            className={`absolute left-1/2 -translate-x-1/2 w-[82%] object-contain pointer-events-none drop-shadow-[0_18px_22px_rgba(0,0,0,0.28)] ${imageClassName}`}
          />
        </div>
      </div>
    );
  }

  // ON HANGERS MODE
  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      {/* Realistic Metal Hook + Matte Ebony Hanger */}
      <motion.div
        animate={{
          rotateZ: isHovered ? -2.2 : 0,
        }}
        transition={{ type: 'spring', stiffness: 240, damping: 16 }}
        style={{ transformOrigin: '50% 6px' }}
        className="relative w-full flex flex-col items-center"
      >
        <svg
          viewBox="0 0 220 72"
          className="w-[58%] max-w-[175px] h-auto z-10 pointer-events-none drop-shadow-[0_5px_6px_rgba(0,0,0,0.2)]"
          style={{ marginBottom: `-${collarDrop + 16}px` }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`hook-${product.id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F5F5" />
              <stop offset="45%" stopColor="#9A9A9A" />
              <stop offset="100%" stopColor="#3F3F46" />
            </linearGradient>
            <linearGradient id={`wood-${product.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2E2A27" />
              <stop offset="50%" stopColor="#171514" />
              <stop offset="100%" stopColor="#090909" />
            </linearGradient>
          </defs>
          {/* Steel hook looping over rail */}
          <path
            d="M110 29 L110 22 C110 15 100 14 100 7 C100 2 119 2 119 10 C119 15 113 17 110 20"
            fill="none"
            stroke={`url(#hook-${product.id})`}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          {/* Chrome collar ring */}
          <rect x="106.5" y="25" width="7" height="5" rx="1.5" fill="#A1A1AA" />
          {/* Sculpted luxury wooden hanger shoulders */}
          <path
            d="M110 29 C92 30 34 50 18 60 C13 63 14 69 22 69 C48 68 88 55 110 55 C132 55 172 68 198 69 C206 69 207 63 202 60 C186 50 128 30 110 29 Z"
            fill={`url(#wood-${product.id})`}
          />
          <path
            d="M28 59 C60 44 92 34 110 33 C128 34 160 44 192 59"
            fill="none"
            stroke="#524A44"
            strokeWidth="1.1"
            opacity="0.65"
          />
        </svg>

        {/* Exact Extracted Garment PNG */}
        <div className="relative w-full flex items-center justify-center z-20">
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className={`w-[88%] max-h-[300px] object-contain transition-transform duration-500 ${
              isHovered
                ? 'drop-shadow-[0_28px_32px_rgba(0,0,0,0.34)]'
                : 'drop-shadow-[0_18px_22px_rgba(0,0,0,0.22)]'
            } ${imageClassName}`}
          />

          {/* Hanging paper price tag clipped to collar/shoulder on the rail */}
          {showHangingTag && (
            <motion.div
              animate={{
                rotateZ: isHovered ? 6 : 2,
                y: isHovered ? 2 : 0,
              }}
              transition={{ type: 'spring', stiffness: 220, damping: 14 }}
              style={{ transformOrigin: '50% 0%' }}
              className="absolute right-[10%] top-[14%] z-30 pointer-events-none"
            >
              {/* Twine cord */}
              <div className="mx-auto w-[1.5px] h-6 bg-stone-500/80" />
              {/* Cream paper tag */}
              <div className="hang-tag-card relative w-[74px] rounded-[3px] border border-stone-300/80 px-2 py-2 text-center">
                <div className="mx-auto mb-1 h-2 w-2 rounded-full border border-amber-700/50 bg-stone-200" />
                <p className="text-[7px] font-mono uppercase tracking-[0.18em] text-ash">WOW</p>
                <p className="mt-0.5 text-[11px] font-mono font-semibold text-obsidian">
                  ₹{product.price.toLocaleString('en-IN')}
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
