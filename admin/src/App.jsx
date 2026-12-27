import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n, { supportedLanguages } from "@safeher/i18n";
import { readSafeherDemoState, safeherDemoStateEvent, } from "@safeher/utils";
import { adminTranslations } from "./admin-translations";
import { adminPortalEvent, appendAdminAuditLog, getUniversityName, readAdminPortalState, updateAdminPortalState, } from "./admin-store";
import { restoreMainAdminSession, signOutAdmin } from "./admin-auth";
import { adminUrl, getAdminPathnameRoute, isSectionPermitted, pathForSection, sectionFromAdminRoute, } from "./routes";
import { AdminHeader } from "./dashboards/admin/AdminHeader";
import { AdminSidebar } from "./dashboards/admin/AdminSidebar";
import "./dashboards/admin/admin.css";
import "../../packages/ui/src/styles.css";
import "./admin-modules.css";

const lazyNamed = (loader, exportName) => lazy(() =>
    loader().then((module) => ({ default: module[exportName] }))
);
const AdminAuthPage = lazyNamed(() => import("./components/AdminAuthPage"), "AdminAuthPage");
const AdminDashboard = lazyNamed(() => import("./dashboards/admin/AdminDashboard"), "AdminDashboard");
const UniversityManagement = lazyNamed(() => import("./components/UniversityManagement"), "UniversityManagement");
const AccountManagement = lazyNamed(() => import("./AccountManagement"), "AccountManagement");
const ScholarshipManagement = lazyNamed(() => import("./ScholarshipManagement"), "ScholarshipManagement");
const ProtectionManagement = lazyNamed(() => import("./ProtectionManagement"), "ProtectionManagement");
const CollaborationManagement = lazyNamed(() => import("./components/CollaborationManagement"), "CollaborationManagement");
const CommunicationCenter = lazyNamed(() => import("./components/CommunicationCenter"), "CommunicationCenter");
const NotificationsCenter = lazyNamed(() => import("./components/CommunicationCenter"), "NotificationsCenter");
const UniversityAdminDashboard = lazyNamed(() => import("./components/UniversityAdminDashboard"), "UniversityAdminDashboard");
const UniversityProfilePage = lazyNamed(() => import("./components/UniversityAdminDashboard"), "UniversityProfilePage");
const MentorRegistration = lazyNamed(() => import("./components/MentorRegistration"), "MentorRegistration");
const AdminSettingsPage = lazyNamed(() => import("./components/AnalyticsAndAudit"), "AdminSettingsPage");
const AuditLogsPage = lazyNamed(() => import("./components/AnalyticsAndAudit"), "AuditLogsPage");
const ReportsAnalyticsPage = lazyNamed(() => import("./components/AnalyticsAndAudit"), "ReportsAnalyticsPage");
for (const language of supportedLanguages) {
    i18n.addResourceBundle(language, "admin", adminTranslations[language], true, true);
}
export function App() {
    const { t: at } = useTranslation("admin");
    const { t } = useTranslation();
    const [session, setSession] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [authRestoreFailed, setAuthRestoreFailed] = useState(false);
    const [route, setRoute] = useState(() => getAdminPathnameRoute());
    const [locationSearch, setLocationSearch] = useState(() => window.location.search);
    const [portalState, setPortalState] = useState(() => readAdminPortalState());
    const [demoState, setDemoState] = useState(() => readSafeherDemoState());
    const [search, setSearch] = useState("");
    const [mobileNav, setMobileNav] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [toast, setToast] = useState("");
    const [initialMessageCollabId, setInitialMessageCollabId] = useState("");
    const showToast = useCallback((message) => setToast(message), []);
    useEffect(() => {
        let active = true;
        restoreMainAdminSession()
            .then((restored) => {
            if (active)
                setSession(restored);
        })
            .catch(() => {
            if (active)
                setAuthRestoreFailed(true);
        })
            .finally(() => {
            if (active)
                setAuthLoading(false);
        });
        return () => {
            active = false;
        };
    }, []);
    useEffect(() => {
        const syncLocation = () => {
            setRoute(getAdminPathnameRoute());
            setLocationSearch(window.location.search);
        };
        const syncPortal = () => setPortalState(readAdminPortalState());
        const syncDemo = () => setDemoState(readSafeherDemoState());
        window.addEventListener("popstate", syncLocation);
        window.addEventListener("hashchange", syncLocation);
        window.addEventListener("safeher:admin-module-change", syncLocation);
        window.addEventListener(adminPortalEvent, syncPortal);
        window.addEventListener(safeherDemoStateEvent, syncDemo);
        window.addEventListener("storage", syncPortal);
        window.addEventListener("storage", syncDemo);
        return () => {
            window.removeEventListener("popstate", syncLocation);
            window.removeEventListener("hashchange", syncLocation);
            window.removeEventListener("safeher:admin-module-change", syncLocation);
            window.removeEventListener(adminPortalEvent, syncPortal);
            window.removeEventListener(safeherDemoStateEvent, syncDemo);
            window.removeEventListener("storage", syncPortal);
            window.removeEventListener("storage", syncDemo);
        };
    }, []);
    useEffect(() => {
        if (!toast)
            return;
        const timer = window.setTimeout(() => setToast(""), 3200);
        return () => window.clearTimeout(timer);
    }, [toast]);
    const navigateTo = useCallback((path, replace = false) => {
        const target = adminUrl(path);
        if (replace)
            window.history.replaceState(null, "", target);
        else
            window.history.pushState(null, "", target);
        setRoute(getAdminPathnameRoute());
        setLocationSearch(window.location.search);
        setMobileNav(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }, []);
    const navigateSection = useCallback((section) => {
        navigateTo(pathForSection(section));
    }, [navigateTo]);
    useEffect(() => {
        if (!session)
            return;
        let active = true;
        const verifySession = async () => {
            try {
                const current = await restoreMainAdminSession();
                if (active && !current) {
                    setSession(null);
                    const currentRoute = getAdminPathnameRoute();
                    navigateTo(`/sign-in?next=${encodeURIComponent(currentRoute)}`, true);
                    showToast(at("auth.sessionExpired"));
                }
            }
            catch {
                if (active) {
                    setSession(null);
                    setAuthRestoreFailed(true);
                    const currentRoute = getAdminPathnameRoute();
                    navigateTo(`/sign-in?next=${encodeURIComponent(currentRoute)}`, true);
                }
            }
        };
        const interval = window.setInterval(verifySession, 60_000);
        const onFocus = () => {
            if (document.visibilityState === "visible")
                verifySession();
        };
        document.addEventListener("visibilitychange", onFocus);
        return () => {
            active = false;
            window.clearInterval(interval);
            document.removeEventListener("visibilitychange", onFocus);
        };
    }, [at, navigateTo, session, showToast]);
    useEffect(() => {
        if (authLoading)
            return;
        if (!session && route !== "/sign-in") {
            const nextParam = route && route !== "/" ? `?next=${encodeURIComponent(route)}` : "";
            navigateTo(`/sign-in${nextParam}`, true);
        }
        else if (session && route === "/sign-in") {
            navigateTo("/dashboard", true);
        }
    }, [authLoading, navigateTo, route, session]);
    const handleUpdatePortal = useCallback((updater) => {
        const next = updateAdminPortalState(updater);
        setPortalState(next);
    }, []);
    const handleAudit = useCallback((entry) => {
        appendAdminAuditLog({
            ...entry,
            actor: session?.name || session?.email || "Admin",
            actorTier: session?.tier || "main",
            targetType: entry.category,
            universityId: session?.universityId,
        });
    }, [session]);
    const handleSignIn = useCallback((nextSession) => {
        setAuthRestoreFailed(false);
        setSession(nextSession);
        const requested = new URLSearchParams(window.location.search).get("next");
        if (requested && requested.startsWith("/") && requested !== "/sign-in" && requested !== "/create-account") {
            navigateTo(requested, true);
        }
        else {
            navigateTo("/dashboard", true);
        }
    }, [navigateTo]);
    const handleSignOut = useCallback(async () => {
        let logoutFailed = false;
        try {
            await signOutAdmin();
        }
        catch {
            logoutFailed = true;
        }
        setSession(null);
        setMobileNav(false);
        navigateTo("/sign-in", true);
        showToast(at(logoutFailed ? "auth.logoutServerError" : "mainNav.logout"));
    }, [at, navigateTo, showToast]);
    const rawSection = session
        ? (sectionFromAdminRoute(route, locationSearch, session.tier) || "dashboard")
        : "dashboard";
    const permitted = session ? isSectionPermitted(rawSection, session.tier) : false;
    const pageTitleForSection = (section) => {
        const mainMap = {
            dashboard: at("mainNav.dashboard"),
            universities: at("mainNav.universities"),
            "university-admins": at("mainNav.universityAdmins"),
            "mentor-registration": at("uniNav.registerMentor"),
            users: at("mainNav.users"),
            collaborations: at("mainNav.collaborations"),
            scholarships: at("mainNav.scholarships"),
            protection: at("mainNav.protection"),
            notifications: at("mainNav.notifications"),
            analytics: at("mainNav.analytics"),
            "audit-logs": at("mainNav.auditLogs"),
            settings: at("mainNav.settings"),
        };
        const uniMap = {
            dashboard: at("uniNav.dashboard"),
            "university-profile": at("uniNav.universityProfile"),
            "mentor-directory": at("uniNav.mentorDirectory"),
            "invite-mentor": at("uniNav.inviteMentor"),
            "mentor-registration": at("uniNav.registerMentor"),
            students: at("uniNav.students"),
            "mentor-requests": at("uniNav.mentorRequests"),
            "my-collaborations": at("uniNav.myCollaborations"),
            messages: at("uniNav.messages"),
            meetings: at("uniNav.meetings"),
            "mentor-performance": at("uniNav.mentorPerformance"),
            "collaboration-reports": at("uniNav.collaborationReports"),
            notifications: at("mainNav.notifications"),
            settings: at("mainNav.settings"),
        };
        return (session?.tier === "university" ? uniMap[section] : mainMap[section]) || at("mainNav.dashboard");
    };
    useEffect(() => {
        if (!session) {
            document.title = `${at("auth.title")} | ${t("brand")}`;
            return;
        }
        document.title = `${pageTitleForSection(rawSection)} | ${t("brand")}`;
    });
    if (route === "/create-account") {
        return (<main className="admin-auth-page">
        <section className="admin-auth-card">
          <span className="admin-module-eyebrow">{at("auth.inviteOnly")}</span>
          <h1>{at("auth.noPublicSignupTitle")}</h1>
          <p className="admin-auth-subtitle">{at("auth.noPublicSignupBody")}</p>
          <button className="button button-gold admin-auth-submit" onClick={() => navigateTo("/sign-in", true)}>
            {at("auth.backToSignIn")}
          </button>
        </section>
      </main>);
    }
    if (authLoading) {
        return <main className="admin-auth-page"><section className="admin-auth-card" role="status">{at("common.loading")}</section></main>;
    }
    if (!session || route === "/sign-in") {
        return (<>
        <Suspense fallback={<div className="admin-demo-notice" role="status">{at("common.loading")}</div>}>
          <AdminAuthPage
            onSignIn={handleSignIn}
            onHome={() => navigateTo("/sign-in")}
            serverError={authRestoreFailed ? at("auth.serverError") : ""}
            onClearServerError={() => setAuthRestoreFailed(false)}
          />
        </Suspense>
        {toast && <div className="toast-message" role="status">{toast}</div>}
      </>);
    }
    const assignedUniversityName = session.tier === "university"
        ? getUniversityName(portalState.universities, session.universityId)
        : undefined;
    const unreadCount = portalState.notifications.filter((n) => session.tier === "main"
        ? n.scope === "main" && !n.read
        : n.scope === "university" && n.universityId === session.universityId && !n.read).length;
    const pageTitle = pageTitleForSection(rawSection);
    const renderSection = () => {
        if (!permitted) {
            return (<section className="panel admin-access-denied admin-restricted-card">
          <ShieldAlert size={28}/>
          <h2>{at("protection.accessDenied")}</h2>
          <p>{at("roles.restrictedBody")}</p>
          <button className="button button-gold" onClick={() => navigateSection("dashboard")}>
            {at("mainNav.dashboard")}
          </button>
        </section>);
        }
        if (session.tier === "main") {
            switch (rawSection) {
                case "dashboard":
                    return (<AdminDashboard portalState={portalState} accounts={demoState.accounts} scholarships={demoState.scholarships} onNavigate={navigateSection}/>);
                case "universities":
                    return (<UniversityManagement mode="universities" portalState={portalState} accounts={demoState.accounts} session={session} globalSearch={search} onUpdatePortal={handleUpdatePortal} showToast={showToast}/>);
                case "university-admins":
                    return (<UniversityManagement mode="admins" portalState={portalState} accounts={demoState.accounts} session={session} globalSearch={search} onUpdatePortal={handleUpdatePortal} showToast={showToast}/>);
                case "mentor-registration":
                    return (<MentorRegistration session={session} onAudit={handleAudit} showToast={showToast}/>);
                case "users":
                    return (<AccountManagement role="user" portalState={portalState} session={session} onAudit={handleAudit} showToast={showToast}/>);
                case "collaborations":
                    return (<CollaborationManagement mode="main-overview" portalState={portalState} accounts={demoState.accounts} session={session} globalSearch={search} onUpdatePortal={handleUpdatePortal} showToast={showToast}/>);
                case "scholarships":
                    return (<ScholarshipManagement showToast={showToast} searchTerm={search} portalState={portalState} onUpdatePortal={handleUpdatePortal} onAudit={handleAudit}/>);
                case "protection":
                    return <ProtectionManagement session={session} showToast={showToast} onAudit={handleAudit}/>;
                case "notifications":
                    return (<NotificationsCenter portalState={portalState} session={session} onUpdatePortal={handleUpdatePortal}/>);
                case "analytics":
                    return (<ReportsAnalyticsPage portalState={portalState} accounts={demoState.accounts} scholarships={demoState.scholarships}/>);
                case "audit-logs":
                    return <AuditLogsPage portalState={portalState} globalSearch={search}/>;
                case "settings":
                    return <AdminSettingsPage session={session} portalState={portalState} showToast={showToast}/>;
                default:
                    return (<AdminDashboard portalState={portalState} accounts={demoState.accounts} scholarships={demoState.scholarships} onNavigate={navigateSection}/>);
            }
        }
        switch (rawSection) {
            case "dashboard":
                return (<UniversityAdminDashboard portalState={portalState} accounts={demoState.accounts} session={session} onNavigate={navigateSection}/>);
            case "university-profile":
                return (<UniversityProfilePage portalState={portalState} session={session} onUpdatePortal={handleUpdatePortal} showToast={showToast}/>);
            case "mentor-registration":
                return (<MentorRegistration portalState={portalState} accounts={demoState.accounts} session={session} onUpdatePortal={handleUpdatePortal} onAudit={handleAudit} showToast={showToast}/>);
            case "students":
                return (<AccountManagement role="user" portalState={portalState} session={session} onAudit={handleAudit} showToast={showToast}/>);
            case "mentor-directory":
            case "invite-mentor":
            case "mentor-requests":
            case "my-collaborations":
            case "meetings":
            case "mentor-performance":
            case "collaboration-reports":
                return (<CollaborationManagement mode={rawSection} portalState={portalState} accounts={demoState.accounts} session={session} globalSearch={search} onUpdatePortal={handleUpdatePortal} onOpenMessages={(collabId) => {
                        setInitialMessageCollabId(collabId);
                        navigateSection("messages");
                    }} showToast={showToast}/>);
            case "messages":
                return (<CommunicationCenter portalState={portalState} session={session} initialCollabId={initialMessageCollabId} onUpdatePortal={handleUpdatePortal} showToast={showToast}/>);
            case "notifications":
                return (<NotificationsCenter portalState={portalState} session={session} onUpdatePortal={handleUpdatePortal}/>);
            case "settings":
                return <AdminSettingsPage session={session} portalState={portalState} showToast={showToast}/>;
            default:
                return (<UniversityAdminDashboard portalState={portalState} accounts={demoState.accounts} session={session} onNavigate={navigateSection}/>);
        }
    };
    return (<div className="app-shell app-shell--admin min-h-screen">
      {mobileNav && (<button className="mobile-backdrop" aria-label={at("common.close")} onClick={() => setMobileNav(false)}/>)}
      <AdminSidebar tier={session.tier} assignedUniversityName={assignedUniversityName} activeSection={rawSection} unreadCount={unreadCount} mobileNav={mobileNav} onNavigate={navigateSection} onHome={() => navigateSection("dashboard")} onSignOut={handleSignOut}/>
      <main className="main-area">
        <AdminHeader role="admin" pageTitle={pageTitle} search={search} setSearch={setSearch} notificationsOpen={notificationsOpen} setNotificationsOpen={setNotificationsOpen} userEmail={session.email} onHome={() => navigateSection("dashboard")} onProfile={() => navigateSection("settings")} onMobileMenu={() => setMobileNav(true)}/>
        <div className="page-content">
          <Suspense fallback={<div className="admin-demo-notice" role="status">{at("common.loading")}</div>}>
            {renderSection()}
          </Suspense>
        </div>
        <footer className="app-footer">
          <span>© 2026 SAFEHER · {t("slogan")}</span>
          <span className="footer-links">
            <button onClick={() => navigateSection("settings")}>{at("mainNav.settings")}</button>
            <button onClick={handleSignOut}>{at("mainNav.logout")}</button>
          </span>
        </footer>
      </main>
      {toast && <div className="toast-message" role="status">{toast}</div>}
    </div>);
}
