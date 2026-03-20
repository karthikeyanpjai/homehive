/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand - warm honey amber
        brand: {
          50:  '#fefbf0',
          100: '#fef3cc',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#f59e0b',
          500: '#d97706',
          600: '#b45309',
          700: '#92400e',
          800: '#78350f',
          900: '#451a03',
        },
        // Surface - warm cream whites
        surface: {
          50:  '#fafaf8',
          100: '#f5f4f0',
          200: '#eeece6',
          300: '#e2dfd6',
          400: '#c8c4ba',
          500: '#a8a49a',
          600: '#7c7870',
          700: '#5a5750',
          800: '#3a3830',
          900: '#1e1c18',
        },
        // Semantic
        success: { light: '#d1fae5', DEFAULT: '#059669', dark: '#065f46' },
        warning: { light: '#fef3c7', DEFAULT: '#d97706', dark: '#92400e' },
        danger:  { light: '#fee2e2', DEFAULT: '#dc2626', dark: '#991b1b' },
        info:    { light: '#dbeafe', DEFAULT: '#2563eb', dark: '#1e40af' },
      },
      fontFamily: {
        sans:    ['DM Sans', 'system-ui', 'sans-serif'],
        serif:   ['DM Serif Display', 'Georgia', 'serif'],
        mono:    ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'card':     '0 1px 3px 0 rgb(0 0 0 / 0.04), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
        'card-md':  '0 4px 6px -1px rgb(0 0 0 / 0.06), 0 2px 4px -2px rgb(0 0 0 / 0.04)',
        'card-lg':  '0 10px 15px -3px rgb(0 0 0 / 0.07), 0 4px 6px -4px rgb(0 0 0 / 0.05)',
        'glow':     '0 0 0 3px rgb(217 119 6 / 0.15)',
        'inner-sm': 'inset 0 1px 2px rgb(0 0 0 / 0.05)',
      },
      backgroundImage: {
        'gradient-warm':    'linear-gradient(135deg, #fefbf0 0%, #fff8e8 50%, #fef3cc 100%)',
        'gradient-brand':   'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
        'gradient-surface': 'linear-gradient(180deg, #fafaf8 0%, #f5f4f0 100%)',
        'gradient-card':    'linear-gradient(145deg, rgba(255,255,255,0.9) 0%, rgba(250,250,248,0.95) 100%)',
        'honeycomb':        "url(\"data:image/svg+xml,%3Csvg width='60' height='52' viewBox='0 0 60 52' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 2L58 18v16L30 50 2 34V18z' fill='none' stroke='%23f59e0b' stroke-width='0.5' stroke-opacity='0.08'/%3E%3C/svg%3E\")",
      },
      animation: {
        'fade-in':       'fadeIn 0.2s ease-out',
        'fade-up':       'fadeUp 0.3s ease-out',
        'slide-in-right':'slideInRight 0.3s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
        'scale-in':      'scaleIn 0.2s ease-out',
        'bounce-soft':   'bounceSoft 0.6s ease-out',
        'shimmer':       'shimmer 1.5s infinite',
        'pulse-soft':    'pulseSoft 2s infinite',
      },
      keyframes: {
        fadeIn:        { from: { opacity: '0' }, to: { opacity: '1' } },
        fadeUp:        { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideInRight:  { from: { opacity: '0', transform: 'translateX(16px)' }, to: { opacity: '1', transform: 'translateX(0)' } },
        slideInLeft:   { from: { opacity: '0', transform: 'translateX(-16px)' }, to: { opacity: '1', transform: 'translateX(0)' } },
        scaleIn:       { from: { opacity: '0', transform: 'scale(0.95)' }, to: { opacity: '1', transform: 'scale(1)' } },
        bounceSoft:    { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-4px)' } },
        shimmer:       { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
        pulseSoft:     { '0%,100%': { opacity: '1' }, '50%': { opacity: '0.6' } },
      },
      transitionTimingFunction: {
        'bounce-out': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
  plugins: [],
}
