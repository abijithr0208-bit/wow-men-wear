import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, UserCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';

export const UserAuthPage: React.FC = () => {
  const { currentUser, loginUser, registerUser } = useStore();
  const navigate = useNavigate();

  usePageMeta(
    'Customer Sign In | Wow Show',
    'Sign in or create your Wow Show customer account to track orders and save preferences.'
  );

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (currentUser) {
    return <Navigate to="/account" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await loginUser(email, password)
          : await registerUser({ fullName, email, password, phone, city });
      if (!res.ok) {
        setError(res.error || 'Authentication failed');
      } else {
        navigate('/account');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-ivory flex items-center justify-center px-4 py-14">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-[28px] border border-stone-200 bg-white p-8 sm:p-10 shadow-luxury space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-obsidian text-ivory">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-ash">
              Wow Show Member
            </p>
            <h1 className="font-display text-3xl font-semibold text-obsidian">
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-2 rounded-full border border-stone-200 bg-alabaster p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-full py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${
              mode === 'login' ? 'bg-obsidian text-ivory' : 'text-ash hover:text-obsidian'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-full py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${
              mode === 'register' ? 'bg-obsidian text-ivory' : 'text-ash hover:text-obsidian'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                Full Name *
              </label>
              <input
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Arjun Sharma"
                className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
              Email Address *
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
              Password *
            </label>
            <input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
            />
          </div>

          {mode === 'register' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                  Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-obsidian focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Mumbai"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-obsidian focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-obsidian py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-ivory hover:bg-graphite transition disabled:opacity-50"
          >
            <span>{loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </motion.div>
    </div>
  );
};
