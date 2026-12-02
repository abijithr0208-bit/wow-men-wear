import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { currentUser, siteContent } = useStore();

  return (
    <footer className="border-t border-stone-200 bg-obsidian text-ivory">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white text-obsidian font-display text-xl font-bold">
                W
              </div>
              <div>
                <p className="font-display text-2xl font-semibold tracking-[0.14em] uppercase">
                  Wow Show
                </p>
                <p className="text-[10px] tracking-[0.26em] text-champagne uppercase">
                  {siteContent.brandTagline}
                </p>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-stone-400">
              Contemporary men&apos;s streetwear, anime-inspired jerseys, and limited-edition
              oversized graphic tees crafted for bold everyday presence.
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.22em] text-stone-400">
              Navigation
            </h3>
            <ul className="space-y-2.5 text-sm text-stone-200">
              <li>
                <Link to="/" className="hover:text-champagne transition">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-champagne transition">
                  Shop All
                </Link>
              </li>
              <li>
                <Link to="/new-arrivals" className="hover:text-champagne transition">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/collections" className="hover:text-champagne transition">
                  Collections
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.22em] text-stone-400">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm text-stone-200">
              <li>
                <Link to="/about" className="hover:text-champagne transition">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-champagne transition">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-champagne transition">
                  Wishlist
                </Link>
              </li>
              <li>
                <Link
                  to={currentUser ? '/account' : '/login'}
                  className="hover:text-champagne transition"
                >
                  {currentUser ? 'My Account' : 'Sign In'}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.22em] text-stone-400">
              Customer Promise
            </h3>
            <ul className="space-y-2 text-xs text-stone-400 leading-relaxed">
              <li>• Complimentary shipping on orders above ₹1,499</li>
              <li>• 7-day easy size exchange on unworn items</li>
              <li>• Authentic Wow Show graphic drops</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Wow Show. All rights reserved.</p>
          <p className="font-mono tracking-[0.18em] uppercase text-[10px]">
            {siteContent.brandTagline}
          </p>
        </div>
      </div>
    </footer>
  );
};
