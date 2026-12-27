import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({
    root: fileURLToPath(new URL(".", import.meta.url)),
    envDir: fileURLToPath(new URL("..", import.meta.url)),
    plugins: [react()],
    publicDir: fileURLToPath(new URL("../public", import.meta.url)),
    define: {
        "import.meta.env.VITE_SAFEHER_STANDALONE": JSON.stringify("true"),
    },
    build: {
        outDir: "dist",
        emptyOutDir: true,
    },
});
