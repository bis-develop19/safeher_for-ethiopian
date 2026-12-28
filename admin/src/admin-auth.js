const accessTokenKey = "safeher-admin-access-token";
const legacySessionKeys = [
    "safeher-admin-demo-role",
    "safeher-admin-demo-email",
    "safeher-admin-demo-name",
    "safeher-admin-demo-tier",
    "safeher-admin-demo-university-id",
    "safeher-admin-demo-account-id",
];
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

export class AdminAuthError extends Error {
    constructor(kind) {
        super(kind);
        this.name = "AdminAuthError";
        this.kind = kind;
    }
}

function clearStoredSession() {
    window.sessionStorage.removeItem(accessTokenKey);
    for (const key of legacySessionKeys) {
        window.sessionStorage.removeItem(key);
    }
}

async function request(path, { token, ...options } = {}) {
    const headers = new Headers(options.headers);
    if (options.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }
    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    let response;
    try {
        response = await fetch(`${apiBaseUrl}${path}`, {
            ...options,
            headers,
        });
    }
    catch {
        throw new AdminAuthError("serverUnavailable");
    }

    if (!response.ok) {
        if (response.status === 401) {
            throw new AdminAuthError("invalidCredentials");
        }
        if (response.status === 403) {
            throw new AdminAuthError("roleRestricted");
        }
        throw new AdminAuthError("serverError");
    }
    if (response.status === 204) {
        return null;
    }

    try {
        return await response.json();
    }
    catch {
        throw new AdminAuthError("serverError");
    }
}

function adminSession(user) {
    if (!user || !Array.isArray(user.roles) || !user.roles.includes("main_admin")) {
        throw new AdminAuthError("roleRestricted");
    }
    return {
        accountId: user.id,
        email: user.email,
        name: user.fullName || user.email,
        tier: "main",
    };
}

async function revokeToken(token) {
    if (!token) {
        return;
    }
    try {
        await request("/auth/logout", { method: "POST", token });
    }
    catch {
        // The access token is discarded locally; the server session expires shortly.
    }
}

export async function signInMainAdmin(email, password) {
    const previousToken = window.sessionStorage.getItem(accessTokenKey);
    clearStoredSession();
    await revokeToken(previousToken);
    const result = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
    });
    if (typeof result?.accessToken !== "string" || !result.accessToken) {
        throw new AdminAuthError("serverError");
    }

    let session;
    try {
        const current = await request("/auth/me", { token: result.accessToken });
        session = adminSession(current?.user);
    }
    catch (error) {
        await revokeToken(result.accessToken);
        if (error instanceof AdminAuthError) {
            throw error;
        }
        throw new AdminAuthError("serverError");
    }

    window.sessionStorage.setItem(accessTokenKey, result.accessToken);
    return session;
}

export async function restoreMainAdminSession() {
    for (const key of legacySessionKeys) {
        window.sessionStorage.removeItem(key);
    }
    const token = window.sessionStorage.getItem(accessTokenKey);
    if (!token) {
        return null;
    }

    try {
        const current = await request("/auth/me", { token });
        return adminSession(current?.user);
    }
    catch (error) {
        if (error instanceof AdminAuthError
            && (error.kind === "serverError" || error.kind === "serverUnavailable")) {
            throw error;
        }
        clearStoredSession();
        await revokeToken(token);
        return null;
    }
}

export function getAdminAccessToken() {
    for (const key of legacySessionKeys) {
        window.sessionStorage.removeItem(key);
    }
    return window.sessionStorage.getItem(accessTokenKey);
}

export async function signOutAdmin() {
    const token = window.sessionStorage.getItem(accessTokenKey);
    clearStoredSession();
    if (!token) {
        return;
    }
    await request("/auth/logout", { method: "POST", token });
}
