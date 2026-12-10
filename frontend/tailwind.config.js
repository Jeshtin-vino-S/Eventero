/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070B19',
          900: '#0D1226',
          800: '#151C36',
          700: '#232D52',
        },
        canvas: '#F4F6FB',
      },
    },
  },
  plugins: [],
};
