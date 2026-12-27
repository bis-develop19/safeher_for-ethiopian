import { fileURLToPath } from "node:url";

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    fileURLToPath(new URL("./index.html", import.meta.url)),
    fileURLToPath(new URL("./admin/**/*.{html,js,jsx}", import.meta.url)),
    fileURLToPath(new URL("./user/**/*.{html,js,jsx}", import.meta.url)),
    fileURLToPath(new URL("./mentor/**/*.{html,js,jsx}", import.meta.url)),
    fileURLToPath(new URL("./packages/**/*.{js,jsx}", import.meta.url)),
  ],
  theme: { extend: {} },
  plugins: [],
};
