import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Lock, ShieldAlert } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';

export const AdminLoginPage: React.FC = () => {
  const { adminUser, adminSessionChecked, loginAdmin } = useStore();
  const navigate = useNavigate();

  usePageMeta(
    'Admin Sign In | Wow Show Operations',
    'Restricted administrator login portal for Wow Show.'
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (adminSessionChecked && adminUser && adminUser.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await loginAdmin(email, password);
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
      } else {
        navigate('/admin', { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-ivory flex items-center justify-center px-4 py-16">
      <motion.form
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-[28px] border border-white/10 bg-[#121215] p-8 sm:p-10 shadow-2xl space-y-6"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-champagne text-obsidian">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.26em] text-champagne">
              Wow Show • Restricted Portal
            </p>
            <h1 className="font-display text-3xl font-semibold text-ivory">Admin Sign In</h1>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-stone-400">
          Authorized administrators only. Customer accounts cannot access the operations portal.
        </p>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-mono uppercase tracking-[0.16em] text-stone-400 mb-1.5">
              Administrator Email
            </label>
            <input
              required
              autoComplete="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter admin email"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-ivory placeholder:text-stone-500 focus:border-champagne focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-[0.16em] text-stone-400 mb-1.5">
              Password
            </label>
            <input
              required
              autoComplete="current-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-ivory placeholder:text-stone-500 focus:border-champagne focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-champagne py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-obsidian hover:bg-white transition disabled:opacity-50"
        >
          <span>{submitting ? 'Verifying...' : 'Access Admin Portal'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.form>
    </div>
  );
};
