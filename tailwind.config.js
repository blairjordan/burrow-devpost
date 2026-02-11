/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './features/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        linen: '#F0F0F0',
        cream: '#FFFAEB',
        mushroom: '#9F8B86',
        paprika: '#B84B30',
        espresso: '#3B2A26',
      },
      fontFamily: {
        headline: ['Bebas Neue', 'System'],
        body: ['SF Pro Text', 'System'],
      },
    },
  },
  plugins: [],
}
