export const safeherDemoStateEvent = "safeher:demo-state-change";
export const safeherUniversityEvent = "safeher:admin-portal-change";
const storageKey = "safeher-admin-demo-state";
const universityStorageKey = "safeher-admin-portal-state";
const seedMainAdmin = {
    id: "main-admin",
    name: "SAFEHER Main Admin",
    email: "admin@safeher.example.org",
    institution: "SAFEHER National",
    role: "main_admin",
    status: "active",
    registrationDate: "2026-01-01",
    passwordSalt: "safeher-main-admin-v1",
    passwordHash: "b1fd314bc4b400fea4f58fa5312a88cd173bec961079e53707423f2f185b193f",
};
const initialAccounts = [
    seedMainAdmin,
    { id: "uadmin-aau-1", name: "Tigist Alemu", email: "tigist.alemu@aau.example.org", institution: "Addis Ababa University", universityId: "uni-aau", role: "university_admin", status: "active", registrationDate: "2026-01-16" },
    { id: "uadmin-bdu-1", name: "Dawit Mekonnen", email: "dawit.m@bdu.example.org", institution: "Bahir Dar University", universityId: "uni-bdu", role: "university_admin", status: "active", registrationDate: "2026-02-09" },
    { id: "uadmin-hu-1", name: "Yonas Girma", email: "yonas.g@hu.example.org", institution: "Hawassa University", universityId: "uni-hu", role: "university_admin", status: "active", registrationDate: "2026-10-03" },
    { id: "user-abeba", name: "Abeba Tesfaye", email: "abeba@example.org", institution: "Addis Ababa University", role: "user", status: "active", registrationDate: "2026-03-14" },
    { id: "user-mekdes", name: "Mekdes Abebe", email: "mekdes.a@example.org", institution: "Addis Ababa University", role: "user", status: "active", registrationDate: "2026-04-02" },
    { id: "user-selam", name: "Selam Kassa", email: "selam.k@example.org", institution: "Hawassa University", role: "user", status: "pending", registrationDate: "2026-12-17" },
    { id: "mentor-hana", name: "Dr. Hana Bekele", email: "mentor@example.org", institution: "Addis Ababa University", universityId: "uni-aau", department: "Computer Science", phone: "+251 911 111 111", role: "mentor", status: "active", registrationDate: "2026-02-20", passwordSalt: "mentor-seed-v1", passwordHash: "733480b5a7bd1514b31611a4993f01795e8f8afca88c13cfd5133a6497ae70bf" },
    { id: "mentor-rahel", name: "Rahel Girma", email: "rahel.g@example.org", institution: "Adama Science and Technology University", universityId: "uni-astu", department: "Engineering", phone: "+251 911 222 222", role: "mentor", status: "active", registrationDate: "2026-05-09", passwordSalt: "mentor-seed-v1", passwordHash: "733480b5a7bd1514b31611a4993f01795e8f8afca88c13cfd5133a6497ae70bf" },
    { id: "mentor-sara", name: "Sara Tadesse", email: "sara.t@example.org", institution: "Hawassa University", universityId: "uni-hu", department: "Public Health", phone: "+251 911 333 333", role: "mentor", status: "pending", registrationDate: "2026-12-15", passwordSalt: "mentor-seed-v1", passwordHash: "733480b5a7bd1514b31611a4993f01795e8f8afca88c13cfd5133a6497ae70bf" },
];
const emptyState = () => ({
    scholarships: [],
    accounts: initialAccounts.map((account) => ({ ...account })),
    accountActivity: [],
});
function mergeSeedAccounts(accounts) {
    const merged = accounts.map((account) => {
        const seed = initialAccounts.find((item) =>
            item.id === account.id
            || item.email.toLowerCase() === account.email.toLowerCase()
        );
        if (seed?.passwordHash && seed.passwordSalt
            && (!account.passwordHash || !account.passwordSalt)) {
            return {
                ...account,
                passwordSalt: seed.passwordSalt,
                passwordHash: seed.passwordHash,
            };
        }
        return account;
    });
    for (const seed of initialAccounts) {
        const emailExists = merged.some((account) => account.email.toLowerCase() === seed.email.toLowerCase());
        const idExists = merged.some((account) => account.id === seed.id);
        if (!emailExists && !idExists)
            merged.push({ ...seed });
    }
    return merged;
}
function normalizeDemoState(value) {
    const accounts = mergeSeedAccounts(value.accounts);
    return {
        ...value,
        accounts,
        accountActivity: Array.isArray(value.accountActivity) ? value.accountActivity : [],
        scholarships: Array.isArray(value.scholarships) ? value.scholarships : [],
    };
}
function isDemoState(value) {
    if (typeof value !== "object" || value === null)
        return false;
    const state = value;
    return Array.isArray(state.scholarships)
        && Array.isArray(state.accounts)
        && Array.isArray(state.accountActivity);
}
export function readSafeherDemoState() {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored)
        return emptyState();
    try {
        const parsed = JSON.parse(stored);
        if (isDemoState(parsed)) {
            const normalized = normalizeDemoState(parsed);
            if (JSON.stringify(normalized) !== JSON.stringify(parsed))
                window.localStorage.setItem(storageKey, JSON.stringify(normalized));
            return normalized;
        }
        console.error("SAFEHER demo state has an unexpected shape; using fresh demo data.");
    }
    catch (error) {
        console.error("SAFEHER demo state could not be read; using fresh demo data.", error);
    }
    return emptyState();
}
export function writeSafeherDemoState(state) {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(safeherDemoStateEvent, { detail: state }));
}

export function readSafeherUniversities() {
    const stored = window.localStorage.getItem(universityStorageKey);
    if (!stored)
        return [];
    try {
        const parsed = JSON.parse(stored);
        if (!Array.isArray(parsed.universities))
            return [];
        return parsed.universities.filter((university) =>
            university?.status === "active"
            && typeof university.id === "string"
            && typeof university.name === "string"
            && university.id.trim()
            && university.name.trim()
        );
    }
    catch (error) {
        console.error("SAFEHER university state could not be read.", error);
        return [];
    }
}
export function updateSafeherDemoState(update) {
    const next = update(readSafeherDemoState());
    writeSafeherDemoState(next);
    return next;
}

export function updateDemoAccountStatus(accountId, status) {
    const current = readSafeherDemoState();
    if (!current.accounts.some((account) => account.id === accountId))
        throw new Error("ACCOUNT_NOT_FOUND");
    return updateSafeherDemoState((state) => ({
        ...state,
        accounts: state.accounts.map((account) =>
            account.id === accountId ? { ...account, status } : account
        ),
    }));
}

function makeAccountId(role) {
    const suffix = typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    return `${role}-${suffix}`;
}

async function hashDemoPassword(password, salt) {
    const bytes = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function createDemoAccount(account, replaceAccountId) {
    const email = account.email.trim();
    const normalizedEmail = email.toLowerCase();
    const current = readSafeherDemoState();
    if (current.accounts.some((item) => item.email.toLowerCase() === normalizedEmail))
        throw new Error("DUPLICATE_EMAIL");
    if (account.id && current.accounts.some((item) => item.id === account.id))
        throw new Error("ACCOUNT_ID_EXISTS");
    if (replaceAccountId
        && !current.accounts.some((item) => item.id === replaceAccountId))
        throw new Error("ACCOUNT_NOT_FOUND");

    const salt = `${account.role}-${crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`}`;
    const passwordHash = await hashDemoPassword(account.password, salt);
    const created = {
        id: account.id || makeAccountId(account.role),
        name: account.name.trim(),
        email,
        institution: account.institution,
        universityId: account.universityId,
        department: account.department,
        phone: account.phone,
        role: account.role,
        status: account.status || "active",
        registrationDate: account.registrationDate || new Date().toISOString().slice(0, 10),
        passwordSalt: salt,
        passwordHash,
    };
    updateSafeherDemoState((state) => ({
        ...state,
        accounts: [
            created,
            ...state.accounts.map((item) =>
                item.id === replaceAccountId ? { ...item, status: "inactive" } : item
            ),
        ],
    }));
    return created;
}

export function findDemoAccountByEmail(email) {
    const normalized = email.trim().toLowerCase();
    return readSafeherDemoState().accounts.find((account) => account.email.toLowerCase() === normalized);
}

export function findDemoAccountById(accountId) {
    return readSafeherDemoState().accounts.find((account) => account.id === accountId);
}

export async function authenticateDemoAccount(email, password, expectedRole) {
    const account = findDemoAccountByEmail(email);
    if (!account || account.status !== "active" || (expectedRole && account.role !== expectedRole))
        return null;

    if (account.passwordHash && account.passwordSalt) {
        const hash = await hashDemoPassword(password, account.passwordSalt);
        return hash === account.passwordHash ? account : null;
    }

    // Legacy seed accounts predate password hashing. They remain usable in demo mode.
    return password.length >= 8 ? account : null;
}
