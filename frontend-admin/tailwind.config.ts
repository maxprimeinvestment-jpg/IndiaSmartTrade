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
        card: '0 1px 0 rgba(255,255,255,0.03), 0 16px 32px rgba(0,0,0,0.35)',
        glow: '0 0 0 1px rgba(91, 141, 239, 0.4), 0 8px 24px rgba(91, 141, 239, 0.18)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #5B8DEF 0%, #8453E2 100%)',
        'card-glass':
          'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)',
      },
      keyframes: {
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'slide-up': 'slideUp 0.25s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
