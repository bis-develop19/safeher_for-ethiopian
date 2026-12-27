export const applicationConfig = {
    role: "admin",
    routes: [
        "/",
        "/sign-in",
        "/create-account",
        "/dashboard",
        "/universities",
        "/university-admins",
        "/users",
        "/students",
        "/mentors",
        "/institutions",
        "/collaborations",
        "/scholarships",
        "/protect",
        "/opportunities",
        "/notifications",
        "/analytics",
        "/audit-logs",
        "/settings",
        "/university-profile",
        "/mentor-directory",
        "/invite-mentor",
        "/mentor-registration",
        "/mentor-requests",
        "/my-collaborations",
        "/messages",
        "/meetings",
        "/mentor-performance",
        "/collaboration-reports",
        "/innovation",
        "/career",
        "/academic",
        "/academy",
    ],
};
export const mainAdminAllowedSections = [
    "dashboard",
    "universities",
    "university-admins",
    "mentor-registration",
    "users",
    "collaborations",
    "scholarships",
    "protection",
    "notifications",
    "analytics",
    "audit-logs",
    "settings",
];
export const universityAdminAllowedSections = [
    "dashboard",
    "university-profile",
    "mentor-directory",
    "invite-mentor",
    "mentor-registration",
    "students",
    "mentor-requests",
    "my-collaborations",
    "messages",
    "meetings",
    "mentor-performance",
    "collaboration-reports",
    "notifications",
    "settings",
];
export function adminBasePrefix() {
    const { pathname } = window.location;
    if (pathname === "/admin" || pathname.startsWith("/admin/"))
        return "/admin";
    return "";
}
export function adminUrl(route) {
    const normalized = route.startsWith("/") ? route : `/${route}`;
    const base = adminBasePrefix();
    return `${base}${normalized}` || "/";
}
export function getAdminPathnameRoute() {
    const hash = window.location.hash.slice(1);
    if (hash)
        return (hash.split("?")[0] || "/").replace(/\/+$/, "") || "/";
    const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
    if (pathname === "/admin")
        return "/dashboard";
    if (pathname.startsWith("/admin/")) {
        return pathname.slice("/admin".length).replace(/\/+$/, "") || "/";
    }
    return pathname;
}
export function sectionFromAdminRoute(route, search, tier) {
    const queryModule = new URLSearchParams(search).get("adminModule");
    if (route === "/dashboard" || route === "/") {
        if (queryModule === "scholarships")
            return "scholarships";
        if (queryModule === "users")
            return "users";
        if (queryModule === "mentors")
            return "mentors";
        return "dashboard";
    }
    const routeMap = {
        "/universities": "universities",
        "/institutions": "universities",
        "/university-admins": "university-admins",
        "/users": "users",
        "/mentors": "mentors",
        "/collaborations": "collaborations",
        "/scholarships": "scholarships",
        "/opportunities": "scholarships",
        "/protect": "protection",
        "/notifications": "notifications",
        "/analytics": "analytics",
        "/audit-logs": "audit-logs",
        "/settings": "settings",
        "/university-profile": "university-profile",
        "/mentor-directory": "mentor-directory",
        "/invite-mentor": "invite-mentor",
        "/mentor-registration": "mentor-registration",
        "/students": "students",
        "/mentor-requests": "mentor-requests",
        "/my-collaborations": "my-collaborations",
        "/messages": "messages",
        "/meetings": "meetings",
        "/mentor-performance": "mentor-performance",
        "/collaboration-reports": "collaboration-reports",
    };
    const mapped = routeMap[route];
    if (!mapped) {
        return tier === "main" ? "dashboard" : "dashboard";
    }
    return mapped;
}
export function isSectionPermitted(section, tier) {
    if (tier === "main") {
        return mainAdminAllowedSections.includes(section);
    }
    return universityAdminAllowedSections.includes(section);
}
export function pathForSection(section) {
    if (section === "dashboard")
        return "/dashboard";
    if (section === "protection")
        return "/protect";
    return `/${section}`;
}
