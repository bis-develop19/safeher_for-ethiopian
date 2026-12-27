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
