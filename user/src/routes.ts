import type { AppRouteConfig } from "@safeher/types";

export const applicationConfig: AppRouteConfig = {
  role: "user",
  routes: [
    "/", "/sign-in", "/create-account", "/dashboard", "/academic", "/academy", "/protect",
    "/opportunities", "/innovation", "/career", "/institutions", "/students", "/mentors",
    "/sessions", "/materials", "/settings",
  ],
};
