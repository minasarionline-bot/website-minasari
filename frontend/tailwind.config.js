/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#e6f7f5',
          100: '#b3e7df',
          200: '#80d7c9',
          300: '#4dc7b3',
          400: '#1ab79d',
          500: '#16a085',
          600: '#128069',
          700: '#0e604d',
          800: '#0a4031',
          900: '#062015',
          950: '#03140d',
        },
        secondary: {
          50: '#fef5e7',
          100: '#fce8bc',
          200: '#fadb91',
          300: '#f8ce66',
          400: '#f6c13b',
          500: '#f4b41a',
          600: '#c39015',
          700: '#926c10',
          800: '#61480b',
          900: '#302406',
          950: '#1a1303',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
