export type AdminModule = "scholarships" | "users" | "mentors";

const moduleNames: AdminModule[] = ["scholarships", "users", "mentors"];

export function getAdminModule(): AdminModule | null {
  const value = new URLSearchParams(window.location.search).get("adminModule");
  return moduleNames.includes(value as AdminModule) ? value as AdminModule : null;
}

export function navigateAdminModule(module: AdminModule | null): void {
  const url = new URL(window.location.href);
  url.pathname = window.location.pathname.startsWith("/admin") ? "/admin/dashboard" : "/dashboard";
  if (module) url.searchParams.set("adminModule", module);
  else url.searchParams.delete("adminModule");
  window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.dispatchEvent(new Event("safeher:admin-module-change"));
}
