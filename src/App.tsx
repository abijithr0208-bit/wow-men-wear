import React from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { AdminGuard } from './components/AdminGuard';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { QuickViewModal } from './components/QuickViewModal';
import { SearchModal } from './components/SearchModal';
import { StoreProvider, useStore } from './context/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { ShopPage } from './pages/ShopPage';
import { UserAuthPage } from './pages/UserAuthPage';
import { WishlistPage } from './pages/WishlistPage';

const ToastBanner: React.FC = () => {
  const { toastMessage } = useStore();
  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full bg-obsidian px-5 py-3 text-xs font-medium text-ivory shadow-2xl border border-white/10"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-champagne text-obsidian">
            <Check className="w-3 h-3" />
          </span>
          <span>{toastMessage}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Public User Website Layout — zero Admin links or controls
const UserWebsiteLayout: React.FC = () => (
  <div className="flex min-h-screen flex-col bg-ivory text-obsidian">
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
    <CartDrawer />
    <SearchModal />
    <QuickViewModal />
  </div>
);

export const App: React.FC = () => {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          {/* 1. PUBLIC USER WEBSITE ("/") */}
          <Route element={<UserWebsiteLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/new-arrivals" element={<ShopPage newArrivalsOnly />} />
            <Route path="/collections" element={<CollectionsPage />} />
            <Route path="/product/:slug" element={<ProductDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
            <Route path="/login" element={<UserAuthPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Route>

          {/* 2. COMPLETELY SEPARATE ADMIN WEBSITE ("/admin") */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin/*"
            element={
              <AdminGuard>
                <AdminDashboardPage />
              </AdminGuard>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastBanner />
      </BrowserRouter>
    </StoreProvider>
  );
};

export default App;
