import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({
    root: fileURLToPath(new URL(".", import.meta.url)),
    envDir: fileURLToPath(new URL("..", import.meta.url)),
    plugins: [react()],
    publicDir: fileURLToPath(new URL("../public", import.meta.url)),
    build: {
        outDir: "dist",
        emptyOutDir: true,
    },
});
