import type { AppRole } from "@safeher/types";

export {
  readSafeherDemoState,
  safeherDemoStateEvent,
  updateSafeherDemoState,
  writeSafeherDemoState,
} from "./demo-state";
export type {
  AdminDemoActivity,
  DemoAccount,
  DemoAccountRole,
  DemoAccountStatus,
  DemoOpportunityCategory,
  DemoScholarship,
  DemoScholarshipStatus,
  SafeherDemoState,
} from "./demo-state";

export function currentRoute() {
  const hash = window.location.hash.slice(1);
  if (hash) return (hash.split("?")[0] || "/").replace(/\/+$/, "") || "/";

  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  const appBase = ["/admin", "/mentor", "/user"].find((base) => pathname === base || pathname.startsWith(`${base}/`));
  if (appBase) return pathname.slice(appBase.length).replace(/\/+$/, "") || "/";
  return pathname;
}

export function navigate(path: string) {
  if (window.location.pathname.startsWith("/apps/") && window.location.hash) {
    window.location.hash = path;
    return;
  }
  const appBase = ["/admin", "/mentor", "/user"].find((base) => (
    window.location.pathname === base || window.location.pathname.startsWith(`${base}/`)
  )) || "";
  const target = path === "/" ? "/" : `${appBase}${path}`;
  window.history.pushState(null, "", target);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export function entryFor(role: AppRole, route = "/dashboard") {
  const base = role === "mentor" ? "/mentor" : role === "admin" ? "/admin" : "/user";
  window.location.href = `${base}${route}`;
}

export function isProtectedRoute(path: string) {
  return path !== "/" && path !== "/sign-in" && path !== "/create-account";
}

export function formatName(email: string) {
  const part = email.split("@")[0] || "Member";
  return part.split(/[._-]/).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export function roleLabel(role: AppRole) {
  if (role === "mentor") return "mentorStudio";
  if (role === "admin") return "admin";
  return "memberSpace";
}
