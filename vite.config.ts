
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: [
        "index.html",
        "user/index.html",
        "mentor/index.html",
        "admin/index.html",
        "user/dashboard/index.html",
        "mentor/dashboard/index.html",
        "admin/dashboard/index.html",
      ],
    },
  },
});
