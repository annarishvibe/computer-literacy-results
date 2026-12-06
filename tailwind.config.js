/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0F9FF',
          100: '#E0F2FE',
          200: '#BAE6FD',
          300: '#7DD3FC',
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E3A8A',
        },
        ink: {
          DEFAULT: '#0B2545',
          soft: '#1E3A5F',
          muted: '#4B6584',
        },
      },
      fontFamily: {
        sans: [
          'Inter Variable',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Display',
          'SF Pro Text',
          'Segoe UI',
          'sans-serif',
        ],
      },
      borderRadius: {
        glass: '28px',
        btn: '22px',
      },
      boxShadow: {
        glass: '0 28px 60px -30px rgba(9, 42, 105, 0.65), 0 4px 16px -6px rgba(9, 42, 105, 0.18)',
        lift: '0 38px 80px -34px rgba(9, 42, 105, 0.75), 0 6px 20px -8px rgba(9, 42, 105, 0.22)',
      },
      transitionTimingFunction: {
        apple: 'cubic-bezier(0.34, 1.2, 0.64, 1)',
      },
      animation: {
        'fade-up': 'fadeUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) both',
        'toast-in': 'toastIn 0.4s cubic-bezier(0.22, 1, 0.36, 1) both',
        'float-slow': 'floatSlow 18s ease-in-out infinite',
        'shimmer': 'shimmer 2.8s linear infinite',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px) scale(0.99)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        toastIn: {
          '0%': { opacity: '0', transform: 'translateY(-16px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(2%, -3%, 0) scale(1.06)' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(220%)' },
        },
      },
    },
  },
  plugins: [],
};
