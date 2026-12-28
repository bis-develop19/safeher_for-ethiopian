const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

const tokenKeys = {
    user: "safeher-user-access-token",
    mentor: "safeher-mentor-access-token",
    admin: "safeher-admin-access-token",
};

const legacyDemoAuthKeys = [
    "safeher-demo-role",
    "safeher-demo-email",
    "safeher-demo-name",
    "safeher-demo-account-id",
    "safeher-demo-university-id",
    "safeher-demo-university-name",
    "safeher-mentor-demo-role",
    "safeher-mentor-demo-email",
    "safeher-mentor-demo-name",
    "safeher-mentor-demo-account-id",
    "safeher-admin-demo-role",
    "safeher-admin-demo-email",
    "safeher-admin-demo-name",
    "safeher-admin-demo-tier",
    "safeher-admin-demo-university-id",
    "safeher-admin-demo-account-id",
];

export class SafeherApiError extends Error {
    constructor(status, code, message) {
        super(message || code || "REQUEST_FAILED");
        this.name = "SafeherApiError";
        this.status = status;
        this.code = code || "REQUEST_FAILED";
    }
}

export function clearLegacyDemoAuthStorage() {
    for (const key of legacyDemoAuthKeys) {
        window.sessionStorage.removeItem(key);
    }
}

function tokenKeyFor(app) {
    return tokenKeys[app] || tokenKeys.user;
}

export function getAccessToken(app) {
    clearLegacyDemoAuthStorage();
    return window.sessionStorage.getItem(tokenKeyFor(app));
}

export function setAccessToken(app, token) {
    clearLegacyDemoAuthStorage();
    if (token) {
        window.sessionStorage.setItem(tokenKeyFor(app), token);
    }
    else {
        window.sessionStorage.removeItem(tokenKeyFor(app));
    }
}

export function clearAccessToken(app) {
    clearLegacyDemoAuthStorage();
    window.sessionStorage.removeItem(tokenKeyFor(app));
}

export async function apiRequest(path, { token, ...options } = {}) {
    const headers = new Headers(options.headers);
    if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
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
        throw new SafeherApiError(0, "SERVER_UNAVAILABLE", "Unable to reach the server. Please try again.");
    }

    if (response.status === 204) {
        return null;
    }

    let data = null;
    try {
        data = await response.json();
    }
    catch {
        data = null;
    }

    if (!response.ok) {
        throw new SafeherApiError(
            response.status,
            data?.code || (response.status === 401 ? "UNAUTHORIZED" : response.status === 403 ? "FORBIDDEN" : response.status === 429 ? "RATE_LIMITED" : "SERVER_ERROR"),
            data?.error || "Request failed"
        );
    }

    return data;
}

export async function fetchActiveUniversities() {
    const data = await apiRequest("/universities");
    if (!Array.isArray(data?.universities)) {
        return [];
    }
    return data.universities.filter((item) => item?.status === "active" && typeof item.id === "string" && typeof item.name === "string");
}

function normalizeUser(user) {
    if (!user || typeof user.id !== "string" || !Array.isArray(user.roles)) {
        throw new SafeherApiError(500, "INVALID_RESPONSE", "Unexpected authentication response.");
    }
    return {
        id: user.id,
        email: user.email,
        fullName: user.fullName || user.email,
        status: user.status,
        roles: user.roles,
        universityId: user.universityId || null,
        universityName: user.universityName || null,
        profileFileId: user.profileFileId || null,
    };
}

async function safeRevoke(token) {
    if (!token)
        return;
    try {
        await apiRequest("/auth/logout", { method: "POST", token });
    }
    catch {
        // Discarded locally; server session will expire automatically.
    }
}

export async function registerUserAccount({ fullName, email, password, universityId, role = "user", preferredLanguage = "en" }) {
    const payload = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        preferredLanguage,
        role,
    };
    if (universityId) {
        payload.universityId = universityId;
    }
    const result = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
    });
    if (typeof result?.accessToken !== "string" || !result.accessToken) {
        throw new SafeherApiError(500, "INVALID_RESPONSE", "Registration succeeded without a valid session.");
    }
    const user = normalizeUser(result.user);
    setAccessToken("user", result.accessToken);
    return user;
}

export async function signInWithPassword(app, email, password, expectedRole) {
    const previousToken = getAccessToken(app);
    clearAccessToken(app);
    await safeRevoke(previousToken);
    const result = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
        }),
    });
    if (typeof result?.accessToken !== "string" || !result.accessToken) {
        throw new SafeherApiError(500, "INVALID_RESPONSE", "Sign-in returned an invalid session.");
    }

    let user;
    try {
        const current = await apiRequest("/auth/me", { token: result.accessToken });
        user = normalizeUser(current?.user);
        if (expectedRole && !user.roles.includes(expectedRole)) {
            throw new SafeherApiError(403, "ROLE_RESTRICTED", "This account does not have access to this workspace.");
        }
    }
    catch (error) {
        await safeRevoke(result.accessToken);
        throw error;
    }

    setAccessToken(app, result.accessToken);
    return user;
}

export async function restoreAuthSession(app, expectedRole) {
    const token = getAccessToken(app);
    if (!token) {
        return null;
    }
    try {
        const current = await apiRequest("/auth/me", { token });
        const user = normalizeUser(current?.user);
        if (expectedRole && !user.roles.includes(expectedRole)) {
            clearAccessToken(app);
            await safeRevoke(token);
            return null;
        }
        return user;
    }
    catch (error) {
        if (error instanceof SafeherApiError && (error.status === 0 || error.status >= 500)) {
            throw error;
        }
        clearAccessToken(app);
        await safeRevoke(token);
        return null;
    }
}

export async function signOutSession(app) {
    const token = getAccessToken(app);
    clearAccessToken(app);
    if (!token) {
        return;
    }
    await apiRequest("/auth/logout", { method: "POST", token });
}

export async function updateCurrentUserProfile(app, updates) {
    const token = getAccessToken(app);
    if (!token) {
        throw new SafeherApiError(401, "UNAUTHORIZED", "Authentication required");
    }
    const result = await apiRequest("/users/me", {
        method: "PATCH",
        token,
        body: JSON.stringify(updates),
    });
    return normalizeUser(result?.user);
}

export async function fetchCurrentUserProfile(app) {
    const token = getAccessToken(app);
    if (!token) {
        throw new SafeherApiError(401, "UNAUTHORIZED", "Authentication required");
    }
    const result = await apiRequest("/users/me", { token });
    return normalizeUser(result?.user);
}

export async function uploadProfileImage(app, file) {
    const token = getAccessToken(app);
    if (!token) {
        throw new SafeherApiError(401, "UNAUTHORIZED", "Authentication required");
    }
    if (!(file instanceof Blob) || file.size === 0) {
        throw new SafeherApiError(400, "FILE_REQUIRED", "Choose a profile image to upload.");
    }
    if (!new Set(["image/jpeg", "image/png", "image/webp"]).has(file.type)) {
        throw new SafeherApiError(415, "UNSUPPORTED_FILE_TYPE", "Choose a JPEG, PNG, or WebP image.");
    }
    if (file.size > 10 * 1024 * 1024) {
        throw new SafeherApiError(413, "FILE_TOO_LARGE", "Profile images must be smaller than 10 MB.");
    }
    const body = new FormData();
    body.append("file", file);
    const result = await apiRequest("/files/profile", {
        method: "POST",
        token,
        body,
    });
    if (typeof result?.file?.id !== "string" || !result.file.id) {
        throw new SafeherApiError(500, "INVALID_RESPONSE", "The uploaded profile image could not be loaded.");
    }
    return result.file;
}

export async function fetchPrivateFileUrl(app, fileId) {
    const token = getAccessToken(app);
    if (!token) {
        throw new SafeherApiError(401, "UNAUTHORIZED", "Authentication required");
    }
    if (typeof fileId !== "string" || !fileId) {
        throw new SafeherApiError(400, "FILE_REQUIRED", "A file identifier is required.");
    }
    const result = await apiRequest(`/files/${encodeURIComponent(fileId)}/download`, { token });
    if (typeof result?.url !== "string" || !result.url) {
        throw new SafeherApiError(500, "INVALID_RESPONSE", "The file download link could not be loaded.");
    }
    return result.url;
}

export async function fetchCurrentMentorProfile() {
    const token = getAccessToken("mentor");
    if (!token) {
        throw new SafeherApiError(401, "UNAUTHORIZED", "Authentication required");
    }
    const result = await apiRequest("/mentors/me", { token });
    return result?.mentor || null;
}

export async function updateCurrentMentorProfile(updates) {
    const token = getAccessToken("mentor");
    if (!token) {
        throw new SafeherApiError(401, "UNAUTHORIZED", "Authentication required");
    }
    const result = await apiRequest("/mentors/me", {
        method: "PATCH",
        token,
        body: JSON.stringify(updates),
    });
    return result?.mentor || null;
}
