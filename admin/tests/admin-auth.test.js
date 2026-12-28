import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { transform } from "esbuild";

const moduleSource = await readFile(new URL("../src/admin-auth.js", import.meta.url), "utf8");
const transformed = await transform(moduleSource, {
    format: "esm",
    define: {
        "import.meta.env.VITE_API_BASE_URL": '"/api"',
    },
});
const authModuleUrl = `data:text/javascript;base64,${Buffer.from(transformed.code).toString("base64")}`;
const auth = await import(authModuleUrl);
const originalWindow = globalThis.window;
const originalFetch = globalThis.fetch;
const originalHeaders = globalThis.Headers;

function installBrowserState(initial = {}) {
    const values = new Map(Object.entries(initial));
    globalThis.window = {
        sessionStorage: {
            getItem: (key) => values.get(key) ?? null,
            setItem: (key, value) => values.set(key, String(value)),
            removeItem: (key) => values.delete(key),
        },
    };
    return values;
}

function mockFetch(responses, calls = []) {
    globalThis.fetch = async (url, options) => {
        calls.push({ url, options });
        const next = responses.shift();
        if (next instanceof Error) {
            throw next;
        }
        return {
            ok: next.status >= 200 && next.status < 300,
            status: next.status,
            json: async () => next.body,
        };
    };
    return calls;
}

test.afterEach(() => {
    globalThis.window = originalWindow;
    globalThis.fetch = originalFetch;
    globalThis.Headers = originalHeaders;
});

test("sign-in uses the API, persists only its token, and verifies Main Admin", async () => {
    const values = installBrowserState({ "safeher-admin-demo-role": "admin" });
    const calls = mockFetch([
        {
            status: 200,
            body: { accessToken: "main-admin-token" },
        },
        {
            status: 200,
            body: {
                user: {
                    id: "f3848122-a242-44f3-bb57-735025aab943",
                    email: "admin@example.com",
                    fullName: "Main Admin",
                    roles: ["main_admin"],
                },
            },
        },
    ]);

    const session = await auth.signInMainAdmin("admin@example.com", "valid-password");

    assert.deepEqual(session, {
        accountId: "f3848122-a242-44f3-bb57-735025aab943",
        email: "admin@example.com",
        name: "Main Admin",
        tier: "main",
    });
    assert.equal(calls[0].url, "/api/auth/login");
    assert.deepEqual(JSON.parse(calls[0].options.body), {
        email: "admin@example.com",
        password: "valid-password",
    });
    assert.equal(calls[1].url, "/api/auth/me");
    assert.equal(calls[1].options.headers.get("Authorization"), "Bearer main-admin-token");
    assert.equal(values.get("safeher-admin-access-token"), "main-admin-token");
    assert.equal(values.has("safeher-admin-demo-role"), false);
    assert.equal(values.has("safeher-admin-demo-email"), false);
});

test("re-sign-in revokes the previous session before starting a new one", async () => {
    const values = installBrowserState({ "safeher-admin-access-token": "previous-token" });
    const calls = mockFetch([
        { status: 204, body: null },
        { status: 200, body: { accessToken: "new-admin-token" } },
        {
            status: 200,
            body: {
                user: {
                    id: "f3848122-a242-44f3-bb57-735025aab943",
                    email: "admin@example.com",
                    fullName: "Main Admin",
                    roles: ["main_admin"],
                },
            },
        },
    ]);

    await auth.signInMainAdmin("admin@example.com", "valid-password");

    assert.equal(calls[0].url, "/api/auth/logout");
    assert.equal(calls[0].options.headers.get("Authorization"), "Bearer previous-token");
    assert.equal(calls[1].url, "/api/auth/login");
    assert.equal(values.get("safeher-admin-access-token"), "new-admin-token");
});

test("sign-in rejects non-Main-Admin roles and revokes the returned token", async () => {
    const values = installBrowserState();
    const calls = mockFetch([
        { status: 200, body: { accessToken: "user-token" } },
        {
            status: 200,
            body: {
                user: {
                    id: "a1c377b8-6ab7-46b8-9d0f-1a277fc262b4",
                    email: "user@example.com",
                    roles: ["user"],
                },
            },
        },
        { status: 204, body: null },
    ]);

    await assert.rejects(
        auth.signInMainAdmin("user@example.com", "valid-password"),
        (error) => error instanceof auth.AdminAuthError && error.kind === "roleRestricted",
    );

    assert.equal(calls[2].url, "/api/auth/logout");
    assert.equal(calls[2].options.headers.get("Authorization"), "Bearer user-token");
    assert.equal(values.has("safeher-admin-access-token"), false);
});

test("sign-in reports invalid credentials and unreachable backend distinctly", async () => {
    installBrowserState();
    mockFetch([{ status: 401, body: { error: "Email or password is incorrect" } }]);
    await assert.rejects(
        auth.signInMainAdmin("admin@example.com", "wrong-password"),
        (error) => error instanceof auth.AdminAuthError && error.kind === "invalidCredentials",
    );

    mockFetch([new Error("connection refused")]);
    await assert.rejects(
        auth.signInMainAdmin("admin@example.com", "valid-password"),
        (error) => error instanceof auth.AdminAuthError && error.kind === "serverUnavailable",
    );
});

test("session restoration validates the stored token and clears stale demo credentials", async () => {
    const values = installBrowserState({
        "safeher-admin-access-token": "persisted-token",
        "safeher-admin-demo-role": "admin",
        "safeher-admin-demo-email": "fake@example.com",
    });
    const calls = mockFetch([{
        status: 200,
        body: {
            user: {
                id: "f3848122-a242-44f3-bb57-735025aab943",
                email: "admin@example.com",
                fullName: "Main Admin",
                roles: ["main_admin"],
            },
        },
    }]);

    const session = await auth.restoreMainAdminSession();

    assert.equal(session.email, "admin@example.com");
    assert.equal(calls[0].url, "/api/auth/me");
    assert.equal(calls[0].options.headers.get("Authorization"), "Bearer persisted-token");
    assert.equal(values.has("safeher-admin-demo-role"), false);
    assert.equal(values.has("safeher-admin-demo-email"), false);
});

test("session restoration clears a revoked token and preserves it on server errors", async () => {
    const values = installBrowserState({ "safeher-admin-access-token": "revoked-token" });
    mockFetch([
        { status: 401, body: { error: "Invalid or expired access token" } },
        { status: 401, body: { error: "Invalid or expired access token" } },
    ]);
    assert.equal(await auth.restoreMainAdminSession(), null);
    assert.equal(values.has("safeher-admin-access-token"), false);

    values.set("safeher-admin-access-token", "temporarily-unavailable-token");
    mockFetch([{ status: 503, body: { error: "unavailable" } }]);
    await assert.rejects(
        auth.restoreMainAdminSession(),
        (error) => error instanceof auth.AdminAuthError && error.kind === "serverError",
    );
    assert.equal(values.get("safeher-admin-access-token"), "temporarily-unavailable-token");
});

test("logout discards local session and revokes the matching backend session", async () => {
    const values = installBrowserState({
        "safeher-admin-access-token": "active-token",
        "safeher-admin-demo-role": "admin",
    });
    const calls = mockFetch([{ status: 204, body: null }]);

    await auth.signOutAdmin();

    assert.equal(calls[0].url, "/api/auth/logout");
    assert.equal(calls[0].options.headers.get("Authorization"), "Bearer active-token");
    assert.equal(values.has("safeher-admin-access-token"), false);
    assert.equal(values.has("safeher-admin-demo-role"), false);
});
