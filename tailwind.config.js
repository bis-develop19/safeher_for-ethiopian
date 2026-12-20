/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./admin/**/*.{html,ts,tsx}",
    "./user/**/*.{html,ts,tsx}",
    "./mentor/**/*.{html,ts,tsx}",
    "./packages/**/*.{ts,tsx}",
  ],
  theme: { extend: {} },
  plugins: [],
};
