import React from 'react';
import { Sparkles } from 'lucide-react';

const ANNOUNCEMENTS = [
  'New Collection Available.',
  'Free Shipping on Selected Orders.',
  'Latest Streetwear Arrivals.',
];

export const AnnouncementBar: React.FC = () => {
  const repeated = [...ANNOUNCEMENTS, ...ANNOUNCEMENTS, ...ANNOUNCEMENTS, ...ANNOUNCEMENTS];

  return (
    <div className="relative w-full overflow-hidden bg-obsidian text-ivory border-b border-white/10 py-2 text-[11px] tracking-[0.22em] uppercase">
      <div className="flex w-max animate-marquee items-center">
        {repeated.map((text, idx) => (
          <div key={`${text}-${idx}`} className="flex items-center gap-6 px-6 whitespace-nowrap">
            <span className="font-medium text-ivory/90">{text}</span>
            <Sparkles className="w-3 h-3 text-champagne shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
};
