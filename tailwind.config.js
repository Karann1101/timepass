/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: '#121826',
          dark: '#0b111e',
          panel: '#0B111E',
        },
        accent: '#00aeef',
        border: '#1e293b',
      },
    },
  },
  plugins: [],
}
