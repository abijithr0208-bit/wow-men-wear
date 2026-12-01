/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        obsidian: '#0A0A0A',
        charcoal: '#141414',
        graphite: '#262626',
        ash: '#737373',
        silver: '#D4D4D4',
        alabaster: '#F6F5F2',
        ivory: '#FAFAF8',
        champagne: '#C8A97E',
      },
      boxShadow: {
        luxury: '0 24px 60px -15px rgba(10, 10, 10, 0.14)',
        garment: '0 26px 38px -14px rgba(0, 0, 0, 0.28)',
      },
    },
  },
  plugins: [],
};
