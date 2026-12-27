import { readSafeherDemoState } from "@safeher/utils";

const portalStorageKey = "safeher-admin-portal-state";
export const adminPortalEvent = "safeher:admin-portal-change";
const sessionRoleKey = "safeher-admin-demo-role";
const sessionEmailKey = "safeher-admin-demo-email";
const sessionNameKey = "safeher-admin-demo-name";
const sessionTierKey = "safeher-admin-demo-tier";
const sessionUniversityKey = "safeher-admin-demo-university-id";
const sessionAccountIdKey = "safeher-admin-demo-account-id";
export const makeAdminId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const initialUniversities = [
    {
        id: "uni-aau",
        name: "Addis Ababa University",
        code: "AAU",
        location: "Addis Ababa",
        region: "Addis Ababa",
        description: "National flagship university partnering across STEM, leadership, and protection referral programs.",
        contactEmail: "safeher@aau.example.org",
        contactPhone: "+251 11 123 4567",
        website: "https://example.org/aau",
        status: "active",
        publishedActivitiesCount: 14,
        createdAt: "2026-01-12T08:00:00.000Z",
        updatedAt: "2026-12-10T09:30:00.000Z",
    },
    {
        id: "uni-bdu",
        name: "Bahir Dar University",
        code: "BDU",
        location: "Bahir Dar",
        region: "Amhara",
        description: "Regional university supporting women in engineering, public health, and scholarship readiness.",
        contactEmail: "safeher@bdu.example.org",
        contactPhone: "+251 58 220 1234",
        website: "https://example.org/bdu",
        status: "active",
        publishedActivitiesCount: 9,
        createdAt: "2026-02-04T08:00:00.000Z",
        updatedAt: "2026-12-08T11:15:00.000Z",
    },
    {
        id: "uni-hu",
        name: "Hawassa University",
        code: "HU",
        location: "Hawassa",
        region: "Sidama",
        description: "University innovation and academic mentorship hub supporting undergraduate and graduate learners.",
        contactEmail: "safeher@hu.example.org",
        contactPhone: "+251 46 220 5678",
        website: "https://example.org/hu",
        status: "active",
        publishedActivitiesCount: 7,
        createdAt: "2026-03-19T08:00:00.000Z",
        updatedAt: "2026-12-15T14:20:00.000Z",
    },
    {
        id: "uni-astu",
        name: "Adama Science and Technology University",
        code: "ASTU",
        location: "Adama",
        region: "Oromia",
        description: "Science and technology partner university focused on research, computing, and career readiness.",
        contactEmail: "safeher@astu.example.org",
        contactPhone: "+251 22 111 2233",
        website: "https://example.org/astu",
        status: "active",
        publishedActivitiesCount: 5,
        createdAt: "2026-04-22T08:00:00.000Z",
        updatedAt: "2026-12-12T10:00:00.000Z",
    },
];
const initialUniversityAdmins = [
    {
        id: "uadmin-aau-1",
        universityId: "uni-aau",
        name: "Tigist Alemu",
        email: "tigist.alemu@aau.example.org",
        title: "University Coordinator",
        status: "active",
        invitedBy: "Main Admin",
        invitedAt: "2026-01-15T09:00:00.000Z",
        activatedAt: "2026-01-16T10:30:00.000Z",
        invitationNote: "Designated AAU SAFEHER focal administrator.",
    },
    {
        id: "uadmin-bdu-1",
        universityId: "uni-bdu",
        name: "Dawit Mekonnen",
        email: "dawit.m@bdu.example.org",
        title: "Student Affairs Lead",
        status: "active",
        invitedBy: "Main Admin",
        invitedAt: "2026-02-07T09:00:00.000Z",
        activatedAt: "2026-02-09T14:00:00.000Z",
    },
    {
        id: "uadmin-hu-0",
        universityId: "uni-hu",
        name: "Marta Desta",
        email: "marta.d@hu.example.org",
        title: "Former Campus Lead",
        status: "replaced",
        invitedBy: "Main Admin",
        invitedAt: "2026-03-20T09:00:00.000Z",
        activatedAt: "2026-03-22T09:00:00.000Z",
        endedAt: "2026-10-01T12:00:00.000Z",
        endReason: "Term completed — transitioned campus responsibilities.",
    },
    {
        id: "uadmin-hu-1",
        universityId: "uni-hu",
        name: "Yonas Girma",
        email: "yonas.g@hu.example.org",
        title: "Academic Support Coordinator",
        status: "active",
        invitedBy: "Main Admin",
        invitedAt: "2026-10-01T12:05:00.000Z",
        activatedAt: "2026-10-03T08:45:00.000Z",
    },
];
const initialMentorMeta = {
    "mentor-hana": {
        mentorId: "mentor-hana",
        expertise: "Computer Science & AI Research",
        subjects: "Python, Data Structures, Research Methods",
        qualifications: "PhD in Computer Science",
        experienceYears: 12,
        availability: "Tue & Thu, 16:00–18:00 EAT",
        bio: "Supports women pursuing computing degrees, research publishing, and graduate fellowships.",
    },
    "mentor-rahel": {
        mentorId: "mentor-rahel",
        expertise: "Renewable Energy & Engineering",
        subjects: "Thermodynamics, Project Design, Grant Writing",
        qualifications: "MSc in Mechanical Engineering",
        experienceYears: 8,
        availability: "Mon & Wed, 14:00–17:00 EAT",
        bio: "Guides engineering students through capstone projects and internship preparation.",
    },
    "mentor-sara": {
        mentorId: "mentor-sara",
        expertise: "Public Health & Academic Writing",
        subjects: "Epidemiology, Biostatistics, Scholarship Essays",
        qualifications: "MPH in Epidemiology",
        experienceYears: 6,
        availability: "Fri, 09:00–12:00 EAT",
        bio: "Mentors undergraduates on public health research and scholarship applications.",
    },
};
const initialCollaborations = [
    {
        id: "collab-aau-hana",
        universityId: "uni-aau",
        mentorId: "mentor-hana",
        mentorName: "Dr. Hana Bekele",
        initiatedBy: "university",
        purpose: "Weekly undergraduate research & scholarship readiness mentorship.",
        teachingArea: "Computer Science & Research Writing",
        proposedSchedule: "Thursdays, 16:00–17:30 EAT",
        supportOffered: "Thesis review, graduate fellowship guidance, coding tutorials.",
        availability: "Tue & Thu evenings",
        message: "We would be glad to collaborate with you for the spring semester cohort.",
        status: "accepted",
        createdAt: "2026-09-12T10:00:00.000Z",
        updatedAt: "2026-09-18T11:30:00.000Z",
        tutorialPlans: ["Week 1–2: Literature Review Clinic", "Week 3–4: Data Analysis with Python"],
        learningMaterials: ["Research Methodology Handbook (PDF)", "Fellowship Statement Template"],
        sessionsSummary: ["Cohort Kickoff — 24 students attended", "Proposal Review Session — 18 drafts reviewed"],
        studentProgressNote: "Demo summary: 18 of 24 mentees completed module 2 milestone.",
        evaluationNote: "High engagement and timely written feedback across sessions.",
        evaluationRating: 5,
        history: [
            { id: "ch-1", actor: "Tigist Alemu", action: "University sent invitation", toStatus: "pending", at: "2026-09-12T10:00:00.000Z" },
            { id: "ch-2", actor: "Dr. Hana Bekele", action: "Mentor accepted invitation", fromStatus: "pending", toStatus: "accepted", at: "2026-09-18T11:30:00.000Z" },
        ],
    },
    {
        id: "collab-bdu-hana",
        universityId: "uni-bdu",
        mentorId: "mentor-hana",
        mentorName: "Dr. Hana Bekele",
        initiatedBy: "mentor",
        purpose: "Cross-university seminar series on women in technology research.",
        teachingArea: "Data Science & Career Pathways",
        proposedSchedule: "Bi-weekly Tuesdays, 17:00 EAT",
        supportOffered: "Virtual seminars and Q&A office hours.",
        availability: "First and third Tuesdays",
        message: "I would like to extend virtual research office hours to Bahir Dar University learners.",
        status: "pending",
        createdAt: "2026-12-16T09:15:00.000Z",
        updatedAt: "2026-12-16T09:15:00.000Z",
        tutorialPlans: [],
        learningMaterials: [],
        sessionsSummary: [],
        studentProgressNote: "",
        evaluationNote: "",
        history: [
            { id: "ch-3", actor: "Dr. Hana Bekele", action: "Mentor submitted collaboration request", toStatus: "pending", at: "2026-12-16T09:15:00.000Z" },
        ],
    },
    {
        id: "collab-aau-rahel",
        universityId: "uni-aau",
        mentorId: "mentor-rahel",
        mentorName: "Rahel Girma",
        initiatedBy: "mentor",
        purpose: "Engineering capstone advisory and internship readiness.",
        teachingArea: "Applied Engineering",
        proposedSchedule: "Wednesdays, 15:00 EAT",
        supportOffered: "Portfolio reviews and mock technical interviews.",
        availability: "Mon & Wed afternoons",
        message: "Requesting to collaborate with final-year engineering students.",
        status: "pending",
        createdAt: "2026-12-18T14:00:00.000Z",
        updatedAt: "2026-12-18T14:00:00.000Z",
        tutorialPlans: [],
        learningMaterials: [],
        sessionsSummary: [],
        studentProgressNote: "",
        evaluationNote: "",
        history: [
            { id: "ch-4", actor: "Rahel Girma", action: "Mentor submitted collaboration request", toStatus: "pending", at: "2026-12-18T14:00:00.000Z" },
        ],
    },
    {
        id: "collab-hu-sara",
        universityId: "uni-hu",
        mentorId: "mentor-sara",
        mentorName: "Sara Tadesse",
        initiatedBy: "university",
        purpose: "Public health scholarship writing workshop.",
        teachingArea: "Public Health",
        proposedSchedule: "Fridays, 10:00–11:30 EAT",
        supportOffered: "Statement of purpose review and research design.",
        availability: "Friday mornings",
        message: "Invited to facilitate a 4-week workshop for graduating students.",
        status: "moreInformation",
        createdAt: "2026-12-11T10:20:00.000Z",
        updatedAt: "2026-12-14T15:00:00.000Z",
        tutorialPlans: [],
        learningMaterials: [],
        sessionsSummary: [],
        studentProgressNote: "",
        evaluationNote: "",
        history: [
            { id: "ch-5", actor: "Yonas Girma", action: "University sent invitation", toStatus: "pending", at: "2026-12-11T10:20:00.000Z" },
            { id: "ch-6", actor: "Sara Tadesse", action: "Requested cohort size and format details", fromStatus: "pending", toStatus: "moreInformation", at: "2026-12-14T15:00:00.000Z" },
        ],
    },
];
const initialState = () => ({
    universities: initialUniversities.map((u) => ({ ...u })),
    universityAdmins: initialUniversityAdmins.map((a) => ({ ...a })),
    mentorMeta: Object.fromEntries(Object.entries(initialMentorMeta).map(([k, v]) => [k, { ...v }])),
    scholarshipMeta: {},
    collaborations: initialCollaborations.map((c) => ({
        ...c,
        tutorialPlans: [...c.tutorialPlans],
        learningMaterials: [...c.learningMaterials],
        sessionsSummary: [...c.sessionsSummary],
        history: c.history.map((h) => ({ ...h })),
    })),
    meetings: [
        {
            id: "mtg-aau-1",
            collaborationId: "collab-aau-hana",
            universityId: "uni-aau",
            mentorId: "mentor-hana",
            mentorName: "Dr. Hana Bekele",
            title: "Mid-Semester Research Cohort Review",
            date: "2026-12-28",
            time: "16:00",
            durationMinutes: 60,
            locationOrLink: "Online / Virtual Room (Demo)",
            agenda: "Review student research outlines and scholarship timelines.",
            status: "scheduled",
            createdAt: "2026-12-15T10:00:00.000Z",
        },
    ],
    messages: [
        {
            id: "msg-aau-1",
            collaborationId: "collab-aau-hana",
            universityId: "uni-aau",
            mentorId: "mentor-hana",
            senderRole: "mentor",
            senderName: "Dr. Hana Bekele",
            body: "Demo message: I have uploaded the Week 3 outline for Thursday's research clinic.",
            sentAt: "2026-12-18T11:20:00.000Z",
            status: "recorded-local",
        },
        {
            id: "msg-aau-2",
            collaborationId: "collab-aau-hana",
            universityId: "uni-aau",
            mentorId: "mentor-hana",
            senderRole: "university-admin",
            senderName: "Tigist Alemu",
            body: "Demo message: Thank you! The student cohort has been notified about the review session.",
            sentAt: "2026-12-18T12:05:00.000Z",
            status: "recorded-local",
        },
    ],
    notifications: [
        {
            id: "notif-main-1",
            scope: "main",
            kind: "mentor-request",
            title: "New mentor collaboration requests",
            body: "2 pending collaboration requests across partner universities (demonstration data).",
            createdAt: "2026-12-18T14:05:00.000Z",
            read: false,
        },
        {
            id: "notif-main-2",
            scope: "main",
            kind: "university",
            title: "Adama Science and Technology University",
            body: "No active University Admin is currently assigned to ASTU.",
            createdAt: "2026-12-15T09:00:00.000Z",
            read: false,
        },
        {
            id: "notif-uni-aau-1",
            scope: "university",
            universityId: "uni-aau",
            kind: "mentor-request",
            title: "Incoming request from Rahel Girma",
            body: "Applied Engineering collaboration request is awaiting review.",
            createdAt: "2026-12-18T14:01:00.000Z",
            read: false,
        },
        {
            id: "notif-uni-aau-2",
            scope: "university",
            universityId: "uni-aau",
            kind: "meeting",
            title: "Upcoming meeting scheduled",
            body: "Mid-Semester Research Cohort Review with Dr. Hana Bekele on 2026-12-28.",
            createdAt: "2026-12-15T10:05:00.000Z",
            read: false,
        },
    ],
    auditLogs: [
        {
            id: "audit-seed-1",
            category: "university-admin",
            action: "University Admin replaced",
            actor: "Main Admin",
            actorTier: "main",
            targetType: "university-admin",
            targetId: "uadmin-hu-0",
            targetName: "Marta Desta (Hawassa University)",
            universityId: "uni-hu",
            previousStatus: "active",
            newStatus: "replaced",
            details: "Replaced by Yonas Girma; record retained for audit history.",
            at: "2026-10-01T12:00:00.000Z",
        },
        {
            id: "audit-seed-2",
            category: "university-admin",
            action: "University Admin activated",
            actor: "Main Admin",
            actorTier: "main",
            targetType: "university-admin",
            targetId: "uadmin-hu-1",
            targetName: "Yonas Girma (Hawassa University)",
            universityId: "uni-hu",
            previousStatus: "invited",
            newStatus: "active",
            at: "2026-10-03T08:45:00.000Z",
        },
        {
            id: "audit-seed-3",
            category: "collaboration",
            action: "Collaboration accepted",
            actor: "Dr. Hana Bekele",
            actorTier: "university",
            targetType: "collaboration",
            targetId: "collab-aau-hana",
            targetName: "Dr. Hana Bekele ↔ Addis Ababa University",
            universityId: "uni-aau",
            previousStatus: "pending",
            newStatus: "accepted",
            at: "2026-09-18T11:30:00.000Z",
        },
    ],
});
function isPortalState(value) {
    if (typeof value !== "object" || value === null)
        return false;
    const candidate = value;
    return Array.isArray(candidate.universities)
        && Array.isArray(candidate.universityAdmins)
        && Array.isArray(candidate.collaborations)
        && Array.isArray(candidate.meetings)
        && Array.isArray(candidate.messages)
        && Array.isArray(candidate.notifications)
        && Array.isArray(candidate.auditLogs)
        && typeof candidate.mentorMeta === "object" && candidate.mentorMeta !== null
        && typeof candidate.scholarshipMeta === "object" && candidate.scholarshipMeta !== null;
}
function normalizeUniversityAdminAssignments(state) {
    const accounts = readSafeherDemoState().accounts;
    const now = new Date().toISOString();
    const normalized = state.universityAdmins.map((assignment) => {
        const account = accounts.find((item) =>
            item.id === assignment.id
            || item.email.toLowerCase() === assignment.email.toLowerCase()
        );
        if (account?.role !== "university_admin"
            || account.universityId !== assignment.universityId)
            return assignment;

        if (assignment.status === "invited" && account.status === "active") {
            return {
                ...assignment,
                status: "active",
                activatedAt: assignment.activatedAt || now,
            };
        }
        if (assignment.status === "active" && account.status === "inactive") {
            return {
                ...assignment,
                status: "inactive",
                endedAt: assignment.endedAt || now,
                endReason: assignment.endReason || "Deactivated in shared demo account repository.",
            };
        }
        return assignment;
    });

    const activeByUniversity = new Map();
    const reconciled = normalized.map((assignment) => {
        if (assignment.status !== "active")
            return assignment;
        if (!activeByUniversity.has(assignment.universityId)) {
            activeByUniversity.set(assignment.universityId, assignment.id);
            return assignment;
        }
        return {
            ...assignment,
            status: "replaced",
            endedAt: assignment.endedAt || now,
            endReason: assignment.endReason || "Replaced to enforce one active University Admin per university.",
        };
    });
    return {
        ...state,
        universityAdmins: reconciled,
    };
}
export function readAdminPortalState() {
    const raw = window.localStorage.getItem(portalStorageKey);
    if (!raw)
        return initialState();
    try {
        const parsed = JSON.parse(raw);
        if (isPortalState(parsed)) {
            const normalized = normalizeUniversityAdminAssignments(parsed);
            if (JSON.stringify(normalized) !== JSON.stringify(parsed)) {
                window.localStorage.setItem(portalStorageKey, JSON.stringify(normalized));
            }
            return normalized;
        }
        console.error("SAFEHER Admin portal state has an unexpected shape; using fresh demo data.");
    }
    catch (error) {
        console.error("SAFEHER Admin portal state could not be parsed; using fresh demo data.", error);
    }
    return initialState();
}
export function writeAdminPortalState(state) {
    window.localStorage.setItem(portalStorageKey, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(adminPortalEvent, { detail: state }));
}
export function updateAdminPortalState(updater) {
    const next = updater(readAdminPortalState());
    writeAdminPortalState(next);
    return next;
}
export function appendAdminAuditLog(entry) {
    const record = {
        ...entry,
        id: makeAdminId("audit"),
        at: new Date().toISOString(),
    };
    updateAdminPortalState((state) => ({
        ...state,
        auditLogs: [record, ...state.auditLogs],
    }));
}
export function readAdminSession() {
    const role = window.sessionStorage.getItem(sessionRoleKey);
    if (role !== "admin")
        return null;
    const email = window.sessionStorage.getItem(sessionEmailKey) || "";
    const accountId = window.sessionStorage.getItem(sessionAccountIdKey);
    const accounts = readSafeherDemoState().accounts;
    const account = (accountId
        ? accounts.find((item) => item.id === accountId)
        : undefined) || accounts.find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (!account || account.status !== "active"
        || (account.role !== "main_admin" && account.role !== "university_admin"))
        return null;
    const tier = account.role === "main_admin" ? "main" : "university";
    return {
        accountId: account.id,
        email: account.email,
        name: account.name,
        tier,
        universityId: tier === "university" ? account.universityId : undefined,
    };
}
export function writeAdminSession(session) {
    window.sessionStorage.setItem(sessionRoleKey, "admin");
    window.sessionStorage.setItem(sessionEmailKey, session.email);
    if (session.accountId)
        window.sessionStorage.setItem(sessionAccountIdKey, session.accountId);
    else
        window.sessionStorage.removeItem(sessionAccountIdKey);
    if (session.name)
        window.sessionStorage.setItem(sessionNameKey, session.name);
    else
        window.sessionStorage.removeItem(sessionNameKey);
    window.sessionStorage.setItem(sessionTierKey, session.tier);
    if (session.tier === "university" && session.universityId) {
        window.sessionStorage.setItem(sessionUniversityKey, session.universityId);
    }
    else {
        window.sessionStorage.removeItem(sessionUniversityKey);
        window.sessionStorage.removeItem(sessionAccountIdKey);
    }
}
export function clearAdminSession() {
    window.sessionStorage.removeItem(sessionRoleKey);
    window.sessionStorage.removeItem(sessionEmailKey);
    window.sessionStorage.removeItem(sessionNameKey);
    window.sessionStorage.removeItem(sessionTierKey);
    window.sessionStorage.removeItem(sessionUniversityKey);
}
export function getActiveUniversityAdmin(universityAdmins, universityId) {
    return universityAdmins.find((a) => a.universityId === universityId && a.status === "active");
}
export function getUniversityName(universities, universityId) {
    if (!universityId)
        return "—";
    return universities.find((u) => u.id === universityId)?.name || universityId;
}
export function adminActorLabel(session) {
    if (!session)
        return "Admin demo account";
    return session.name || session.email || "Admin demo account";
}
