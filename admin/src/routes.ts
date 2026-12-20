import type { AppRouteConfig } from "@safeher/types";

export const applicationConfig: AppRouteConfig = {
  role: "admin",
  routes: [
    "/", "/sign-in", "/create-account", "/dashboard", "/students", "/mentors", "/institutions",
    "/protect", "/opportunities", "/innovation", "/career", "/academic", "/academy", "/settings",
  ],
};
