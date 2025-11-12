/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: '#9333EA', // Purple
        secondary: '#C084FC', // Lilac
        accent: '#E9D5FF', // Light lilac
      }
    },
  },
  plugins: [],
}