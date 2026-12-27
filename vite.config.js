import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
function dashboardPathFallback() {
    const rewrite = (request) => {
        if (!("url" in request) || typeof request.url !== "string")
            return;
        const [pathname, query] = request.url.split("?");
        const match = pathname.match(/^\/(user|mentor|admin)(?:\/.*)?$/);
        if (match && !pathname.endsWith(".html") && !/\.[^/]+$/.test(pathname)) {
            Reflect.set(request, "url", `/${match[1]}/dashboard/index.html${query ? `?${query}` : ""}`);
        }
    };
    return {
        name: "safeher-dashboard-path-fallback",
        configureServer(server) {
            server.middlewares.use((request, _response, next) => {
                rewrite(request);
                next();
            });
        },
        configurePreviewServer(server) {
            server.middlewares.use((request, _response, next) => {
                rewrite(request);
                next();
            });
        },
    };
}
export default defineConfig({
    plugins: [react(), dashboardPathFallback()],
    server: {
        proxy: {
            "/api": {
                target: process.env.SAFEHER_BACKEND_URL || "http://127.0.0.1:3000",
                changeOrigin: true,
            },
        },
    },
    resolve: {
        alias: [
            { find: /^@safeher\/utils$/, replacement: fileURLToPath(new URL("./packages/utils/src/index.js", import.meta.url)) },
            { find: /^@safeher\/ui\/primitives$/, replacement: fileURLToPath(new URL("./packages/ui/src/DashboardPrimitives.jsx", import.meta.url)) },
            { find: /^@safeher\/ui\/data$/, replacement: fileURLToPath(new URL("./packages/ui/src/data.js", import.meta.url)) },
            { find: /^@safeher\/ui$/, replacement: fileURLToPath(new URL("./packages/ui/src/index.js", import.meta.url)) },
            { find: /^@safeher\/i18n$/, replacement: fileURLToPath(new URL("./packages/i18n/src/index.js", import.meta.url)) },
            { find: /^@safeher\/types$/, replacement: fileURLToPath(new URL("./packages/types/src/index.js", import.meta.url)) },
        ],
    },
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
