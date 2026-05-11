/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ─── Refined Institutional Modernism palette ───
        ink: {
          50:  '#F4F5F7',
          100: '#E4E7ED',
          200: '#C8CDD8',
          300: '#9CA5B8',
          400: '#6B7691',
          500: '#475067',
          600: '#2F3548',
          700: '#1F2436',
          800: '#141828',
          900: '#0F1320',
          950: '#080A12',
        },
        parchment: {
          50:  '#FCFAF5',
          100: '#FAF7F0',
          200: '#F4EFE3',
          300: '#E6E1D4',
          400: '#D4CDBC',
          500: '#B5AB95',
        },
        gold: {
          50:  '#FBF6E9',
          100: '#F5EAC9',
          200: '#EBD89C',
          300: '#DBBE6E',
          400: '#C8A96A',
          500: '#A8884A',
          600: '#856B36',
          700: '#5D4A24',
        },
        success: {
          50:  '#F0F7F1',
          100: '#D8EBDC',
          500: '#5A7D5A',
          600: '#3F5C40',
          700: '#2A4129',
        },
        warning: {
          50:  '#FCF6E8',
          100: '#F7EAC2',
          500: '#C99A2C',
          600: '#9C7616',
        },
        danger: {
          50:  '#FBEFEA',
          100: '#F5D9CD',
          500: '#B85C3C',
          600: '#8E4128',
          700: '#6A2E1B',
        },
      },
      fontFamily: {
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        'display': '-0.015em',
        'eyebrow': '0.18em',
      },
      boxShadow: {
        'card':       '0 1px 2px rgba(15, 19, 32, 0.04), 0 4px 12px rgba(15, 19, 32, 0.04)',
        'card-hover': '0 4px 8px rgba(15, 19, 32, 0.06), 0 16px 32px rgba(15, 19, 32, 0.08)',
        'inset-line': 'inset 0 -1px 0 rgba(15, 19, 32, 0.06)',
        'gold-glow':  '0 0 0 3px rgba(200, 169, 106, 0.25)',
      },
      backgroundImage: {
        'paper-grain': "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.025 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        'gold-gradient':  'linear-gradient(135deg, #DBBE6E 0%, #C8A96A 50%, #A8884A 100%)',
      },
      keyframes: {
        'fade-in':       { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        'slide-up':      { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'slide-down':    { from: { opacity: 0, transform: 'translateY(-8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        'scale-in':      { from: { opacity: 0, transform: 'scale(0.96)' }, to: { opacity: 1, transform: 'scale(1)' } },
        'shimmer':       { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        'pulse-soft':    { '0%, 100%': { opacity: 0.7 }, '50%': { opacity: 1 } },
      },
      animation: {
        'fade-in':    'fade-in 0.4s ease-out both',
        'slide-up':   'slide-up 0.3s cubic-bezier(0.32, 0.72, 0, 1)',
        'slide-down': 'slide-down 0.3s ease-out both',
        'scale-in':   'scale-in 0.2s ease-out both',
        'shimmer':    'shimmer 1.6s linear infinite',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
