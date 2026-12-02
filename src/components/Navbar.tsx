import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AnnouncementBar } from './AnnouncementBar';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'New Arrivals', to: '/new-arrivals' },
  { label: 'Collections', to: '/collections' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export const Navbar: React.FC = () => {
  const { cartCount, wishlist, currentUser, setIsCartOpen, setIsSearchOpen } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 w-full">
      <AnnouncementBar />
      <nav
        className={`transition-all duration-300 border-b ${
          scrolled
            ? 'bg-ivory/90 backdrop-blur-xl border-stone-200/80 shadow-[0_10px_30px_-15px_rgba(0,0,0,0.08)]'
            : 'bg-ivory/80 backdrop-blur-md border-stone-200/50'
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 sm:px-8 py-3.5">
          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden inline-flex items-center justify-center rounded-full p-2 text-obsidian hover:bg-stone-200/60 transition"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Wow Show Brand Logo */}
          <Link to="/" className="group flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-full border border-obsidian bg-obsidian text-ivory transition-transform duration-300 group-hover:scale-105">
              <span className="font-display text-lg font-semibold tracking-tighter">W</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-champagne border-2 border-ivory" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display text-lg sm:text-xl font-bold tracking-[0.14em] text-obsidian uppercase">
                Wow Show
              </span>
              <span className="hidden sm:block text-[9px] tracking-[0.26em] text-ash uppercase mt-0.5">
                Wear Your Style. Own Your Attitude.
              </span>
            </div>
          </Link>

          {/* Desktop Center Navigation */}
          <div className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative text-xs font-medium uppercase tracking-[0.16em] transition-colors py-1 ${
                    isActive ? 'text-obsidian' : 'text-ash hover:text-obsidian'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-obsidian"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>

          {/* Customer Utility Actions (No Admin links anywhere) */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <Link
              to={currentUser ? '/account' : '/login'}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-obsidian hover:bg-obsidian hover:text-ivory transition"
            >
              <User className="w-3.5 h-3.5" />
              <span>{currentUser ? currentUser.fullName.split(' ')[0] : 'Sign In'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-obsidian hover:bg-stone-200/70 transition"
              aria-label="Search products"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <Link
              to="/wishlist"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-obsidian hover:bg-stone-200/70 transition"
              aria-label="Wishlist"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-obsidian px-1 text-[9px] font-semibold text-ivory">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex h-9 items-center gap-1.5 rounded-full bg-obsidian px-3 sm:px-4 text-xs font-medium text-ivory hover:bg-graphite transition"
              aria-label="Shopping bag"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline tracking-wider uppercase text-[11px]">Bag</span>
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-champagne px-1 text-[10px] font-bold text-obsidian">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-obsidian/50 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-[82%] max-w-xs flex-col justify-between bg-ivory p-6 shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                  <span className="font-display text-lg font-bold tracking-[0.14em] uppercase">
                    Wow Show
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-full p-1.5 hover:bg-stone-200/70"
                    aria-label="Close navigation menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-6 flex flex-col gap-2">
                  {NAV_LINKS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `rounded-xl px-3 py-3 text-sm font-medium uppercase tracking-[0.14em] transition ${
                          isActive ? 'bg-obsidian text-ivory' : 'text-obsidian hover:bg-stone-200/60'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                  <NavLink
                    to={currentUser ? '/account' : '/login'}
                    className={({ isActive }) =>
                      `mt-2 flex items-center gap-2 rounded-xl border border-stone-300 px-3 py-3 text-sm font-medium uppercase tracking-[0.14em] transition ${
                        isActive ? 'bg-obsidian text-ivory' : 'text-obsidian hover:bg-stone-200/60'
                      }`
                    }
                  >
                    <User className="w-4 h-4" />
                    <span>{currentUser ? 'My Account' : 'Sign In / Register'}</span>
                  </NavLink>
                </div>
              </div>

              <div className="border-t border-stone-200 pt-4 text-[11px] text-ash tracking-[0.18em] uppercase">
                Wear Your Style. Own Your Attitude.
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
