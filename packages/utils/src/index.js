export { findDemoAccountByEmail, findDemoAccountById, readSafeherDemoState, readSafeherUniversities, safeherDemoStateEvent, safeherUniversityEvent, updateDemoAccountStatus, updateSafeherDemoState, writeSafeherDemoState, } from "./demo-state.js";
export { SafeherApiError, apiRequest, clearAccessToken, clearLegacyDemoAuthStorage, fetchActiveUniversities, fetchCurrentMentorProfile, fetchCurrentUserProfile, fetchPrivateFileUrl, getAccessToken, registerUserAccount, restoreAuthSession, setAccessToken, signInWithPassword, signOutSession, updateCurrentMentorProfile, updateCurrentUserProfile, uploadProfileImage, } from "./auth-api.js";
export function currentRoute() {
    const hash = window.location.hash.slice(1);
    if (hash)
        return (hash.split("?")[0] || "/").replace(/\/+$/, "") || "/";
    const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
    const appBase = ["/admin", "/mentor", "/user"].find((base) => pathname === base || pathname.startsWith(`${base}/`));
    if (appBase)
        return pathname.slice(appBase.length).replace(/\/+$/, "") || "/";
    return pathname;
}
export function navigate(path) {
    const appBase = ["/admin", "/mentor", "/user"].find((base) => (window.location.pathname === base || window.location.pathname.startsWith(`${base}/`))) || "";
    const target = path === "/" ? "/" : `${appBase}${path}`;
    window.history.pushState(null, "", target);
    window.dispatchEvent(new PopStateEvent("popstate"));
}
export function entryFor(role, route = "/dashboard") {
    const base = role === "mentor" ? "/mentor" : role === "admin" ? "/admin" : "/user";
    window.location.href = `${base}${route}`;
}
export function isProtectedRoute(path) {
    return path !== "/" && path !== "/sign-in" && path !== "/create-account";
}
export function formatName(email) {
    const part = email.split("@")[0] || "Member";
    return part.split(/[._-]/).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}
export function roleLabel(role) {
    if (role === "mentor")
        return "mentorStudio";
    if (role === "admin")
        return "admin";
    return "memberSpace";
}
