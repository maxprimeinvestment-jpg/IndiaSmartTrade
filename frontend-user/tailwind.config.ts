import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: '#08090E',
          surface: '#0F1219',
          elevated: '#161B26',
          subtle: '#1B2130',
        },
        border: {
          DEFAULT: '#1F2533',
          subtle: '#161B26',
          strong: '#2A3142',
        },
        text: {
          DEFAULT: '#E6E8EE',
          muted: '#8B90A0',
          subtle: '#5C6273',
        },
        brand: {
          50: '#EEF3FF',
          100: '#D9E3FF',
          400: '#7BA1F5',
          DEFAULT: '#5B8DEF',
          600: '#3F6FCC',
          700: '#2E5AAF',
          dark: '#3F6FCC',
        },
        bull: {
          DEFAULT: '#22C55E',
          soft: '#15392A',
        },
        bear: {
          DEFAULT: '#EF4444',
          soft: '#3B1D1F',
        },
        warn: {
          DEFAULT: '#F59E0B',
          soft: '#392A12',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(91, 141, 239, 0.4), 0 8px 24px rgba(91, 141, 239, 0.18)',
        card: '0 1px 0 rgba(255,255,255,0.03), 0 16px 32px rgba(0,0,0,0.35)',
        sheet: '0 -10px 30px rgba(0,0,0,0.5)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #5B8DEF 0%, #8453E2 100%)',
        'bull-gradient': 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)',
        'bear-gradient': 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
        'hero-radial':
          'radial-gradient(60% 60% at 50% 0%, rgba(91, 141, 239, 0.18) 0%, rgba(8, 9, 14, 0) 100%)',
        'card-glass':
          'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)',
      },
      keyframes: {
        flashGreen: {
          '0%': { backgroundColor: 'rgba(34, 197, 94, 0.25)' },
          '100%': { backgroundColor: 'rgba(34, 197, 94, 0)' },
        },
        flashRed: {
          '0%': { backgroundColor: 'rgba(239, 68, 68, 0.25)' },
          '100%': { backgroundColor: 'rgba(239, 68, 68, 0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'flash-green': 'flashGreen 0.6s ease-out',
        'flash-red': 'flashRed 0.6s ease-out',
        shimmer: 'shimmer 2s linear infinite',
        'slide-up': 'slideUp 0.25s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
