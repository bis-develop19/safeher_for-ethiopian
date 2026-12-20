import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";

function dashboardPathFallback(): Plugin {
  return {
    name: "safeher-dashboard-path-fallback",
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (!("url" in request) || typeof request.url !== "string") {
          next();
          return;
        }
        const [pathname, query] = request.url.split("?");
        const match = pathname.match(/^\/(user|mentor|admin)(?:\/.*)?$/);
        if (match && !pathname.endsWith(".html")) {
          Reflect.set(request, "url", `/${match[1]}/dashboard/index.html${query ? `?${query}` : ""}`);
        }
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
        "apps/user/index.html",
        "apps/mentor/index.html",
        "apps/admin/index.html",
        "mentor/index.html",
        "admin/index.html",
        "user/dashboard/index.html",
        "mentor/dashboard/index.html",
        "admin/dashboard/index.html",
      ],
    },
  },
});
