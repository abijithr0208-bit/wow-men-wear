import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { submitContactMessage } from '../services/dataService';

export const ContactPage: React.FC = () => {
  const { siteContent } = useStore();

  usePageMeta(
    'Contact | Wow Show',
    'Get in touch with Wow Show customer concierge and studio support.'
  );

  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitContactMessage(form);
    setSent(true);
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-ivory py-14 sm:py-20"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-[11px] font-mono uppercase tracking-[0.26em] text-ash">
            Client Concierge
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-obsidian">
            Contact Us
          </h1>
          <p className="text-sm leading-relaxed text-ash">
            Questions about sizing, bulk capsule inquiries, or order updates? Reach out to the Wow
            Show studio team directly.
          </p>

          <div className="space-y-4 pt-2 text-sm text-obsidian">
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-champagne" />
              <span>{siteContent.contactEmail}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-champagne" />
              <span>{siteContent.contactPhone}</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-champagne" />
              <span>{siteContent.contactAddress}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-[28px] border border-stone-200 bg-white p-6 sm:p-10 space-y-5 shadow-luxury"
          >
            {sent && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Message received! Our studio concierge will respond shortly.</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                  Your Name
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                  Email
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                Subject
              </label>
              <input
                required
                type="text"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-ash mb-1.5">
                Message
              </label>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:border-obsidian focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-obsidian px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory hover:bg-graphite transition"
            >
              <Send className="w-4 h-4" />
              <span>Send Message</span>
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  );
};
