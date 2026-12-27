import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({
    root: fileURLToPath(new URL(".", import.meta.url)),
    envDir: fileURLToPath(new URL("..", import.meta.url)),
    resolve: {
        alias: [
            { find: /^@safeher\/utils$/, replacement: fileURLToPath(new URL("../packages/utils/src/index.js", import.meta.url)) },
            { find: /^@safeher\/ui\/primitives$/, replacement: fileURLToPath(new URL("../packages/ui/src/DashboardPrimitives.jsx", import.meta.url)) },
            { find: /^@safeher\/ui\/data$/, replacement: fileURLToPath(new URL("../packages/ui/src/data.js", import.meta.url)) },
            { find: /^@safeher\/ui$/, replacement: fileURLToPath(new URL("../packages/ui/src/index.js", import.meta.url)) },
            { find: /^@safeher\/i18n$/, replacement: fileURLToPath(new URL("../packages/i18n/src/index.js", import.meta.url)) },
            { find: /^@safeher\/types$/, replacement: fileURLToPath(new URL("../packages/types/src/index.js", import.meta.url)) },
        ],
    },
    plugins: [react()],
    server: {
        proxy: {
            "/api": {
                target: process.env.SAFEHER_BACKEND_URL || "http://127.0.0.1:3000",
                changeOrigin: true,
            },
        },
    },
    publicDir: fileURLToPath(new URL("../public", import.meta.url)),
    define: {
        "import.meta.env.VITE_SAFEHER_STANDALONE": JSON.stringify("true"),
    },
    build: {
        outDir: "dist",
        emptyOutDir: true,
    },
});
