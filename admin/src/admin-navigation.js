const moduleNames = ["scholarships", "users", "mentors"];
export function getAdminModule() {
    const value = new URLSearchParams(window.location.search).get("adminModule");
    return moduleNames.includes(value) ? value : null;
}
export function navigateAdminModule(module) {
    const url = new URL(window.location.href);
    const inCombinedMode = window.location.pathname === "/admin" || window.location.pathname.startsWith("/admin/");
    if (module) {
        url.pathname = inCombinedMode ? "/admin/dashboard" : "/dashboard";
        url.searchParams.set("adminModule", module);
    }
    else {
        url.pathname = inCombinedMode ? "/admin/dashboard" : "/dashboard";
        url.searchParams.delete("adminModule");
    }
    window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new Event("safeher:admin-module-change"));
}
export function navigateAdminRoute(path) {
    const inCombinedMode = window.location.pathname === "/admin" || window.location.pathname.startsWith("/admin/");
    const [rawPathname, rawSearch] = path.split("?");
    const normalized = rawPathname.startsWith("/") ? rawPathname : `/${rawPathname}`;
    const targetPath = inCombinedMode ? `/admin${normalized}` : normalized;
    const target = `${targetPath}${rawSearch ? `?${rawSearch}` : ""}`;
    window.history.pushState(null, "", target);
    window.dispatchEvent(new PopStateEvent("popstate"));
    window.dispatchEvent(new Event("safeher:admin-module-change"));
}
