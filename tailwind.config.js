/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        ink: { 950: '#07080c', 900: '#0d0f15', 800: '#141720', 700: '#1c2030', 600: '#272c3f' },
        brand: { 300: '#f7d49b', 400: '#f3c277', 500: '#eea94d', 600: '#d98f2f' },
        mint: { 400: '#4fd1b0', 500: '#2fb894' },
      },
      boxShadow: {
        glow: '0 8px 30px -8px rgba(238,169,77,.45)',
        soft: '0 10px 40px -12px rgba(0,0,0,.6)',
      },
      keyframes: {
        'fade-up': { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'slide-in': { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
        'toast-in': { from: { opacity: 0, transform: 'translateY(12px) scale(.96)' }, to: { opacity: 1, transform: 'none' } },
        dots: { '0%,80%,100%': { opacity: 0.25, transform: 'scale(.8)' }, '40%': { opacity: 1, transform: 'scale(1)' } },
      },
      animation: {
        'fade-up': 'fade-up .4s ease both',
        'fade-in': 'fade-in .25s ease both',
        'slide-in': 'slide-in .25s ease both',
        'toast-in': 'toast-in .25s ease both',
        dots: 'dots 1.2s infinite ease-in-out',
      },
    },
  },
  plugins: [],
};
