import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { usePageMeta } from '../hooks/usePageMeta';

export const AboutPage: React.FC = () => {
  usePageMeta(
    "About Us | WOW MEN'S WEAR",
    "Learn about WOW MEN'S WEAR — Wear Your Style. Own Your Attitude."
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-ivory py-14 sm:py-20"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-8 space-y-14">
        <div className="space-y-5">
          <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-ash">
            About WOW MEN&apos;S WEAR
          </p>
          <h1 className="font-display text-4xl sm:text-6xl font-semibold leading-[1.06] text-obsidian">
            WEAR YOUR STYLE. OWN YOUR ATTITUDE.
          </h1>
          <p className="max-w-3xl text-base sm:text-lg leading-relaxed text-ash">
            WOW MEN&apos;S WEAR was built around one conviction: everyday menswear should never
            blend into the background. Our curated drops unite oversized streetwear silhouettes,
            anime-inspired graphic jerseys, and bold contemporary art prints.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              title: 'Signature Graphics',
              body: 'Every garment in our archive showcases expressive front and back artwork—from anime streetwear jerseys to motorsport and botanical editions.',
            },
            {
              title: 'Interactive Rail Experience',
              body: 'Browse our studio catalog the way it lives in an atelier—gliding piece by piece on hangers or styled on studio male silhouettes.',
            },
            {
              title: 'Tailored Street Fit',
              body: 'Available across S, M, L, XL, and XXL so every silhouette drapes effortlessly with modern streetwear attitude.',
            },
          ].map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-[24px] border border-stone-200 bg-white p-7 space-y-3"
            >
              <h2 className="font-display text-2xl font-semibold text-obsidian">{pillar.title}</h2>
              <p className="text-sm leading-relaxed text-ash">{pillar.body}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-obsidian p-8 sm:p-10 text-ivory">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-champagne">
              Season 2026
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold">
              Step onto the interactive clothing rail.
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-ivory px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-obsidian hover:bg-champagne transition"
          >
            <span>Shop Collection</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
};
