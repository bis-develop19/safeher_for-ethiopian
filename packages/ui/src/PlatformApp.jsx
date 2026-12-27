import { useEffect, useState } from "react";
import { ArrowRight, Bookmark, BookOpen, BriefcaseBusiness, Check, ChevronDown, ChevronLeft, Clock3, Eye, EyeOff, FileText, Filter, GraduationCap, Heart, HeartHandshake, Lightbulb, MessageCircle, MoreHorizontal, Plus, Search, ShieldAlert, ShieldCheck, Siren, Sparkles, X, } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguagePicker } from "./DashboardHeader";
import { formatDate, formatNumber, formatTime } from "@safeher/i18n";
import { SafeherLogo } from "./SafeherLogo";
import { OpportunityIcon, SectionHeading } from "./DashboardPrimitives";
import { courses, extensions, mentorStudents, opportunities, pillars } from "./data";
import { authenticateDemoAccount, createDemoAccount, currentRoute, entryFor, findDemoAccountByEmail, findDemoAccountById, formatName, isProtectedRoute, navigate, readSafeherDemoState, readSafeherUniversities, roleLabel, safeherDemoStateEvent, safeherUniversityEvent, } from "@safeher/utils";
export function PlatformApp({ config, components }) {
    const { application, routes } = { application: config.role, routes: config.routes };
    const { t, i18n } = useTranslation();
    const [route, setRoute] = useState(currentRoute);
    const [locationSearch, setLocationSearch] = useState(() => window.location.search);
    const [search, setSearch] = useState("");
    const [mobileNav, setMobileNav] = useState(false);
    const [modal, setModal] = useState(null);
    const [toast, setToast] = useState("");
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [userEmail, setUserEmail] = useState(() => sessionStorage.getItem("safeher-demo-email") || "abeba@example.org");
    const [displayName, setDisplayName] = useState(() => sessionStorage.getItem("safeher-demo-name") || "");
    const [studentUniversity, setStudentUniversity] = useState(() => {
        const account = findDemoAccountById(sessionStorage.getItem("safeher-demo-account-id") || "");
        return account?.universityId ? { id: account.universityId, name: account.institution } : null;
    });
    const [saved, setSaved] = useState([]);
    const [filter, setFilter] = useState("all");
    const [demoState, setDemoState] = useState(readSafeherDemoState);
    useEffect(() => {
        const syncDemoState = () => setDemoState(readSafeherDemoState());
        window.addEventListener(safeherDemoStateEvent, syncDemoState);
        window.addEventListener("storage", syncDemoState);
        return () => {
            window.removeEventListener(safeherDemoStateEvent, syncDemoState);
            window.removeEventListener("storage", syncDemoState);
        };
    }, []);
    useEffect(() => {
        const updateRoute = () => setRoute(currentRoute());
        const updateLocationSearch = () => setLocationSearch(window.location.search);
        window.addEventListener("hashchange", updateRoute);
        window.addEventListener("popstate", updateRoute);
        window.addEventListener("popstate", updateLocationSearch);
        window.addEventListener("safeher:admin-module-change", updateLocationSearch);
        return () => {
            window.removeEventListener("hashchange", updateRoute);
            window.removeEventListener("popstate", updateRoute);
            window.removeEventListener("popstate", updateLocationSearch);
            window.removeEventListener("safeher:admin-module-change", updateLocationSearch);
        };
    }, []);
    const authRole = sessionStorage.getItem("safeher-demo-role") || null;
    const modeRole = application;
    useEffect(() => {
        if (authRole !== "user")
            return;
        const account = findDemoAccountById(sessionStorage.getItem("safeher-demo-account-id") || "");
        if (!account || account.role !== "user" || account.status !== "active")
            return;
        const university = account.universityId
            ? { id: account.universityId, name: account.institution }
            : null;
        setStudentUniversity(university);
        sessionStorage.setItem("safeher-demo-university-id", account.universityId || "");
        sessionStorage.setItem("safeher-demo-university-name", account.institution || "");
    }, [authRole, demoState]);
    useEffect(() => {
        if (isProtectedRoute(route) && !authRole) {
            navigate(`/sign-in?next=${encodeURIComponent(route)}`);
            return;
        }
        if (authRole && authRole !== application && route !== "/sign-in" && route !== "/create-account") {
            entryFor(authRole, route === "/" ? "/dashboard" : route);
        }
    }, [route, application, authRole]);
    const routeIsAvailable = routes.includes(route);
    const pageTitle = route === "/dashboard" ? t("dashboard")
        : route === "/institutions" && modeRole === "admin" ? t("universities")
            : pillars.find((pillar) => `/${pillar.id}` === route) ? t(pillars.find((pillar) => `/${pillar.id}` === route).titleKey)
                : extensions.find((item) => `/${item.id}` === route) ? t(extensions.find((item) => `/${item.id}` === route).titleKey)
                    : route === "/students" ? t(modeRole === "admin" ? "users" : "students")
                        : route === "/mentors" ? t("mentors")
                            : route === "/sessions" ? t("sessions")
                                : route === "/materials" ? t("materials")
                                    : route === "/settings" ? t("settings")
                                        : t("dashboard");
    useEffect(() => {
        if (!toast)
            return;
        const timeout = window.setTimeout(() => setToast(""), 3200);
        return () => window.clearTimeout(timeout);
    }, [toast]);
    useEffect(() => {
        const adminModule = application === "admin" && route === "/dashboard"
            ? new URLSearchParams(locationSearch).get("adminModule")
            : null;
        const baseTitle = route === "/" ? t("welcome")
            : route === "/sign-in" ? t("signIn")
                : route === "/create-account" ? t("createAccount")
                    : pageTitle;
        const title = adminModule ? i18n.t(`nav.${adminModule}`, { ns: "admin" }) : baseTitle;
        document.title = `${title} | ${t("brand")}`;
    }, [application, i18n, locationSearch, pageTitle, route, t]);
    const showToast = (message) => setToast(message);
    const go = (path) => {
        setMobileNav(false);
        navigate(path);
    };
    const handleSignOut = () => {
        sessionStorage.removeItem("safeher-demo-role");
        sessionStorage.removeItem("safeher-demo-email");
        sessionStorage.removeItem("safeher-demo-name");
        sessionStorage.removeItem("safeher-demo-account-id");
        sessionStorage.removeItem("safeher-demo-university-id");
        sessionStorage.removeItem("safeher-demo-university-name");
        setUserEmail("");
        setDisplayName("");
        setStudentUniversity(null);
        navigate("/");
        showToast(t("signOut"));
    };
    const toggleSaved = (title) => {
        setSaved((items) => items.includes(title) ? items.filter((item) => item !== title) : [...items, title]);
        showToast(saved.includes(title) ? t("removedSavedItem") : t("savedForLater"));
    };
    const finishSignIn = (account) => {
        const role = account.role;
        const email = account.email;
        const name = account.name;
        sessionStorage.setItem("safeher-demo-role", role);
        sessionStorage.setItem("safeher-demo-email", email);
        sessionStorage.setItem("safeher-demo-account-id", account.id);
        sessionStorage.setItem("safeher-demo-university-id", account.universityId || "");
        sessionStorage.setItem("safeher-demo-university-name", account.institution || "");
        if (name)
            sessionStorage.setItem("safeher-demo-name", name);
        else
            sessionStorage.removeItem("safeher-demo-name");
        setUserEmail(email);
        setDisplayName(name);
        setStudentUniversity(account.universityId
            ? { id: account.universityId, name: account.institution }
            : null);
        const hashQuery = window.location.hash.split("?")[1] || "";
        const requestedRoute = new URLSearchParams(window.location.search).get("next")
            || new URLSearchParams(hashQuery).get("next")
            || (isProtectedRoute(route) ? route : "/dashboard");
        entryFor(role, requestedRoute.startsWith("/") ? requestedRoute : "/dashboard");
    };
    if (route === "/create-account" && application !== "user") {
        return <AccessDeniedPage go={() => entryFor("user", "/create-account")}/>;
    }
    if (route === "/sign-in" || route === "/create-account") {
        return (<>
        <AuthPage mode={route === "/create-account" ? "signup" : "signin"} application={application} onSignedIn={finishSignIn} go={go}/>
        {toast && <Toast message={toast}/>}
      </>);
    }
    if (route === "/") {
        return (<>
        <LandingPage go={go} openAuth={() => go("/sign-in")}/>
        {toast && <Toast message={toast}/>}
      </>);
    }
    if (isProtectedRoute(route) && !authRole) {
        return <AuthPage mode="signin" application={application} onSignedIn={finishSignIn} go={go}/>;
    }
    if (authRole && authRole !== application) {
        return <AccessDeniedPage go={(path) => entryFor(authRole, path)}/>;
    }
    if (!routeIsAvailable) {
        return <AccessDeniedPage go={go}/>;
    }
    const publishedScholarships = application === "user"
        ? demoState.scholarships.filter((item) => item.status === "published" && item.deadline >= new Date().toISOString().slice(0, 10))
        : [];
    const userOpportunities = [
        ...opportunities,
        ...publishedScholarships.map((item) => {
            const category = item.category || "Scholarship";
            return {
                ...item,
                typeId: category.toLowerCase(),
                typeKey: category === "Other" ? "categoryOther" : `category${category}`,
            };
        }),
    ];
    const filteredOpportunities = userOpportunities.filter((item) => {
        const title = "titleKey" in item ? t(item.titleKey) : item.title;
        const matchesText = `${title} ${item.organization} ${t(item.typeKey)}`.toLowerCase().includes(search.toLowerCase());
        const matchesFilter = filter === "all" || item.typeId === filter;
        return matchesText && matchesFilter;
    });
    const dashboardHome = () => <components.Home name={displayName || formatName(userEmail)} university={studentUniversity} go={go} openModal={setModal} showToast={showToast} toggleSaved={toggleSaved} saved={saved}/>;
    const pageContent = () => {
        if (route === "/dashboard") {
            return dashboardHome();
        }
        if (route === "/academic" || route === "/academy") {
            return <AcademicPage go={go} showToast={showToast} locationSearch={locationSearch}/>;
        }
        if (route === "/protect") {
            return modeRole === "admin" ? dashboardHome() : <ProtectPage openModal={() => setModal("report")} showToast={showToast}/>;
        }
        if (route === "/opportunities") {
            if (modeRole === "admin")
                return dashboardHome();
            return <OpportunitiesPage search={search} filter={filter} setFilter={setFilter} items={filteredOpportunities} saved={saved} toggleSaved={toggleSaved}/>;
        }
        if (route === "/career" && modeRole === "admin") {
            const employment = opportunities.filter((item) => item.typeId === "employment" && `${t(item.titleKey)} ${item.organization}`.toLowerCase().includes(search.toLowerCase()));
            return <OpportunitiesPage search={search} filter="employment" setFilter={setFilter} items={employment} saved={saved} toggleSaved={toggleSaved}/>;
        }
        if (route === "/innovation") {
            return <InnovationPage openModal={setModal}/>;
        }
        if (route === "/institutions" && modeRole === "admin") {
            return <InstitutionsPage search={search} showToast={showToast}/>;
        }
        if (route === "/career" || route === "/institutions") {
            const item = extensions.find((extension) => extension.id === route.slice(1));
            return <ExtensionPage title={t(item?.titleKey || "career")} description={t(item?.descriptionKey || "careerDescription")} showToast={showToast}/>;
        }
        if (route === "/students")
            return modeRole === "admin" ? <AdminUsersPage search={search} openModal={setModal} showToast={showToast}/> : <StudentsPage showToast={showToast}/>;
        if (route === "/mentors")
            return <MentorsPage search={search} openModal={setModal} showToast={showToast}/>;
        if (route === "/sessions")
            return <SessionsPage showToast={showToast}/>;
        if (route === "/materials")
            return <MaterialsPage showToast={showToast}/>;
        if (route === "/settings")
            return <SettingsPage
                showToast={showToast}
                openModal={setModal}
                profile={{
                    name: displayName || formatName(userEmail),
                    email: userEmail,
                    university: studentUniversity?.name || "Addis Ababa University",
                }}
            />;
        return <components.Home name={displayName || formatName(userEmail)} go={go} openModal={setModal} showToast={showToast} toggleSaved={toggleSaved} saved={saved}/>;
    };
    return (<div className={`app-shell app-shell--${modeRole} min-h-screen`}>
      {mobileNav && <button className="mobile-backdrop" aria-label={t("closeNavigation")} onClick={() => setMobileNav(false)}/>}
      <components.Sidebar route={route} go={go} mobileNav={mobileNav} signOut={handleSignOut}/>
      <main className="main-area">
        <components.Header role={modeRole} pageTitle={pageTitle} search={search} setSearch={setSearch} notificationsOpen={notificationsOpen} setNotificationsOpen={setNotificationsOpen} userEmail={userEmail} onHome={() => go("/")} onProfile={() => setModal("profile")} onMobileMenu={() => setMobileNav(true)}/>
        {application === "user" && authRole === "user" && <UserAccountStatusNotice status={demoState.accounts.find((account) => account.role === "user" && account.email.toLowerCase() === userEmail.toLowerCase())?.status}/>}
        <div className="page-content">
          <div className="page-heading">
            <div><p className="eyebrow">{t(roleLabel(modeRole))}</p><h1>{pageTitle}</h1></div>
            {modeRole === "mentor" && route === "/sessions" && <button className="button button-primary" onClick={() => setModal("new-session")}><Plus size={16}/> {t("newSession")}</button>}
          </div>
          {pageContent()}
        </div>
        <footer className="app-footer"><span>© 2026 SAFEHER · {t("slogan")}</span><span className="footer-links"><button onClick={() => go("/protect")}>{t("support")}</button><button onClick={() => setModal("profile")}>{t("settings")}</button></span></footer>
      </main>
      {modal && <Modal
        type={modal}
        close={() => setModal(null)}
        showToast={showToast}
        profile={{ name: displayName || formatName(userEmail), email: userEmail, university: studentUniversity?.name || "Addis Ababa University" }}
        onProfileSave={(profile) => {
            setDisplayName(profile.name);
            setUserEmail(profile.email);
            sessionStorage.setItem("safeher-demo-name", profile.name);
            sessionStorage.setItem("safeher-demo-email", profile.email);
        }}
      />}
      {toast && <Toast message={toast}/>}
    </div>);
}
function AccessDeniedPage({ go }) {
    const { t } = useTranslation();
    return (<main className="auth-page">
      <section className="auth-form-wrap">
        <span className="eyebrow">{t("workspace")}</span>
        <h2>{t("accessDeniedTitle")}</h2>
        <p className="auth-subtitle">{t("accessDeniedBody")}</p>
        <button className="button button-primary" onClick={() => go("/dashboard")}>{t("goToDashboard")}</button>
      </section>
    </main>);
}
function UserAccountStatusNotice({ status }) {
    const { t } = useTranslation("user");
    if (!status || status === "active")
        return null;
    return <div className="account-demo-status" role="status">{t("accountStatus.notice", { status: t(`accountStatus.${status}`) })}</div>;
}
function AcademicPage({ go, showToast, locationSearch }) {
    const { t } = useTranslation();
    const [tab, setTab] = useState("all");
    const selectedCourseKey = new URLSearchParams(locationSearch).get("course");
    const selectedCourse = courses.find((course) => course.titleKey === selectedCourseKey);
    if (selectedCourse) {
        return <div className="page-stack">
      <button className="text-button" onClick={() => go("/academic")}><ChevronLeft size={15}/> {t("browseCourses")}</button>
      <section className="panel course-lesson-panel">
        <span className="eyebrow">{t(selectedCourse.categoryKey)} · {t("withMentor", { mentor: selectedCourse.mentor })}</span>
        <h2>{t(selectedCourse.titleKey)}</h2>
        <p>{t(selectedCourse.descriptionKey)}</p>
        <div className="course-lesson-title"><span>{t("currentLesson")}</span><h3>{t(selectedCourse.nextLessonKey)}</h3></div>
        <div className="course-lesson-progress">
          <div className="progress-track" role="progressbar" aria-label={t("courseProgress", { course: t(selectedCourse.titleKey) })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={selectedCourse.progress}><span style={{ width: `${selectedCourse.progress}%` }}/></div>
          <strong>{t("courseProgressLabel", { progress: formatNumber(selectedCourse.progress) })}</strong>
        </div>
      </section>
    </div>;
    }
    const activeCourses = courses.filter((course) => course.progress > 0);
    const tabs = [
        { id: "all", label: t("academicCoursesAll") },
        { id: "courses", label: t("courses") },
        { id: "tutorials", label: t("tutorials") },
        { id: "research", label: t("research") },
        { id: "mentorship", label: t("mentorship") },
    ];
    return <div className="page-stack">
    <section className="panel learning-panel academic-continue-panel">
      <SectionHeading eyebrow={t("pickUpLearning")} title={t("continueLearning")}/>
      {activeCourses.length ? <div className="course-list">{activeCourses.map((course) => <div className="course-row" key={course.titleKey}>
        <div className={`course-icon course-${course.color}`}><BookOpen size={19}/></div><div className="course-info"><strong>{t(course.titleKey)}</strong><small>{t("currentLesson")}: {t(course.nextLessonKey)}</small><div className="progress-track" role="progressbar" aria-label={t("courseProgress", { course: t(course.titleKey) })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={course.progress}><span style={{ width: `${course.progress}%` }}/></div></div><b className="progress-label">{formatNumber(course.progress)}%</b><button className="button button-outline" onClick={() => go(`/academic?course=${encodeURIComponent(course.titleKey)}`)}>{t("continueLearning")} <ArrowRight size={15}/></button>
      </div>)}</div> : <div className="empty-learning-state"><p>{t("noActiveCourses")}</p><button className="text-button" onClick={() => setTab("all")}>{t("browseCourses")} <ArrowRight size={15}/></button></div>}
    </section>
    <div className="feature-banner academic-banner"><div><span className="welcome-kicker"><GraduationCap size={15}/> {t("learnAtYourPace")}</span><h2>{t("knowledgeOpensDoors")}</h2><p>{t("academicBannerDescription")}</p><button className="button button-gold" onClick={() => showToast(t("learningPlanReady"))}>{t("exploreLearningPaths")} <ArrowRight size={16}/></button></div><div className="banner-stats"><strong>24</strong><span>{t("learningPaths")}</span><strong>36</strong><span>{t("expertMentors")}</span></div></div>
    <div className="tab-row">{tabs.map((item) => <button key={item.id} className={tab === item.id ? "tab-active" : ""} onClick={() => setTab(item.id)}>{item.label}</button>)}</div>
    <div className="course-catalog">{courses.filter((course) => tab === "all" || tab === "courses" || course.categoryId === tab).map((course, index) => <article className="catalog-card" key={course.titleKey}><div className={`catalog-art catalog-art-${index + 1}`}><span>{t(course.categoryKey).toUpperCase()}</span><BookOpen size={30}/></div><div className="catalog-card-body"><span className="eyebrow">{t(course.categoryKey)} · {t("lessonsCount", { count: 6, formattedCount: formatNumber(6) })}</span><h3>{t(course.titleKey)}</h3><p>{t(course.descriptionKey)}</p><div className="catalog-meta"><span className="avatar avatar-lilac">{course.mentor[0]}</span><span>{course.mentor}</span><span className="meta-spacer"/><span><Clock3 size={14}/> {t("courseDuration")}</span></div><button className="button button-outline full-width" onClick={() => go(`/academic?course=${encodeURIComponent(course.titleKey)}`)}>{course.progress > 0 ? t("continueLearning") : t("getStarted")} <ArrowRight size={15}/></button></div></article>)}</div>
    <section className="panel mentor-callout"><span className="mentor-callout-icon"><HeartHandshake size={21}/></span><div><span className="eyebrow">{t("personalizedSupport")}</span><h3>{t("learningTogetherTitle")}</h3><p>{t("learningTogetherDesc")}</p></div><button className="button button-primary" onClick={() => go("/students")}>{t("findMentor")} <ArrowRight size={15}/></button></section>
  </div>;
}
function ProtectPage({ openModal, showToast }) {
    const { t } = useTranslation();
    const [sosConfirmationOpen, setSosConfirmationOpen] = useState(false);
    const [sosDemoActivated, setSosDemoActivated] = useState(false);
    const supportOptions = [
        { title: t("talkSupport"), desc: t("talkSupportDesc"), icon: MessageCircle, label: t("exploreSupport") },
        { title: t("knowRights"), desc: t("knowRightsDesc"), icon: FileText, label: t("readGuide") },
        { title: t("planSafety"), desc: t("planSafetyDesc"), icon: ShieldCheck, label: t("viewResources") },
    ];
    return <div className="page-stack">
    <section className="protect-hero"><div className="protect-orbit"><ShieldCheck size={38}/></div><div><span className="welcome-kicker">{t("protectEyebrow")}</span><h2>{t("protectHeadline")}</h2><p>{t("protectIntro")}</p><button className="button button-gold" onClick={openModal}>{t("startReport")} <ArrowRight size={15}/></button></div></section>
    <div className="privacy-note"><ShieldCheck size={18}/><div><strong>{t("privacyTitle")}</strong><p>{t("reportDisclaimer")} {t("demoEmergencyNotice")}</p></div><span>{t("privateByDesign")}</span></div>
    <SectionHeading eyebrow={t("supportNearYou")} title={t("support")}/>
    <div className="support-options">{supportOptions.map(({ title, desc, icon: Icon, label }) => <article className="panel support-option" key={title}><span className="support-option-icon"><Icon size={21}/></span><h3>{title}</h3><p>{desc}</p><button className="text-button" onClick={openModal}>{label} <ArrowRight size={15}/></button></article>)}</div>
    <section className="panel case-tracker"><SectionHeading eyebrow={t("demoTracking")} title={t("supportPathways")}/><p>{t("demoCaseNotice")}</p><div className="case-row"><span className="case-status-icon"><HeartHandshake size={18}/></span><div><strong>SH-DEMO-014 · {t("trustedReferral")}</strong><small>{t("referralShared")} · Dec 16, 2026</small></div><span className="status-pill status-approved">{t("referralShared")}</span><button className="text-button" onClick={() => showToast(t("demoCaseNotice"))}>{t("viewPathway")} <ArrowRight size={14}/></button></div><div className="case-row"><span className="case-status-icon"><Clock3 size={18}/></span><div><strong>SH-DEMO-009 · {t("wellbeingSupport")}</strong><small>{t("followUp")} {t("available")} · Dec 10, 2026</small></div><span className="status-pill status-review">{t("followUp")}</span><button className="text-button" onClick={() => showToast(t("demoCaseNotice"))}>{t("viewPathway")} <ArrowRight size={14}/></button></div></section>
    <section className="sos-panel" aria-labelledby="sos-heading">
      <div className="sos-panel-copy">
        <span className="eyebrow">{t("immediateDanger")}</span>
        <h3 id="sos-heading">{t("sosEmergencyAlert")}</h3>
        <p>{t("emergencyNotice")}</p>
        <p className="sos-demo-label"><ShieldAlert size={15}/> {t("sosDemoNotice")}</p>
        <button className="button sos-button" onClick={() => setSosConfirmationOpen(true)}><Siren size={18}/> {t("sosEmergencyAlert")}</button>
        {sosDemoActivated && <p className="sos-activated-message" role="status">{t("sosDemoActivated")}</p>}
      </div>
      <div className="sos-contacts">
        <h4>{t("sosContactsHeading")}</h4>
        <div><strong>{t("sosLocalEmergencyContact")}</strong><p>{t("sosLocalEmergencyGuidance")}</p></div>
        <div><strong>{t("sosTrustedContact")}</strong><p>{t("sosTrustedContactGuidance")}</p></div>
        <small>{t("sosContactUnavailable")}</small>
      </div>
    </section>
    {sosConfirmationOpen && <div className="modal-backdrop" onMouseDown={(event) => {
                if (event.target === event.currentTarget)
                    setSosConfirmationOpen(false);
            }}>
      <section className="modal-card sos-confirmation" role="dialog" aria-modal="true" aria-labelledby="sos-confirmation-title" aria-describedby="sos-confirmation-message">
        <div className="modal-heading"><div><span className="eyebrow">{t("sosDemoNotice")}</span><h2 id="sos-confirmation-title">{t("sosConfirmationTitle")}</h2></div><button className="icon-button" aria-label={t("close")} onClick={() => setSosConfirmationOpen(false)}><X size={18}/></button></div>
        <p id="sos-confirmation-message">{t("sosConfirmationMessage")}</p>
        <div className="sos-confirmation-actions"><button className="button button-outline" onClick={() => setSosConfirmationOpen(false)}>{t("cancel")}</button><button className="button sos-button" onClick={() => {
                setSosDemoActivated(true);
                setSosConfirmationOpen(false);
            }}><Siren size={16}/> {t("sosConfirmAction")}</button></div>
      </section>
    </div>}
  </div>;
}
function getSafeExternalUrl(value) {
    try {
        const url = new URL(value);
        if ((url.protocol !== "http:" && url.protocol !== "https:") || !url.hostname || url.username || url.password)
            return null;
        return url.toString();
    }
    catch {
        return null;
    }
}
function OpportunitiesPage({ search, filter, setFilter, items, saved, toggleSaved }) {
    const { t } = useTranslation();
    const filters = [
        { id: "all", label: t("all") },
        { id: "scholarship", label: t("categoryScholarship") },
        { id: "fellowship", label: t("categoryFellowship") },
        { id: "internship", label: t("categoryInternship") },
        { id: "employment", label: t("categoryEmployment") },
    ];
    return <div className="page-stack">
    <div className="feature-banner opportunity-banner"><div><span className="welcome-kicker"><Sparkles size={14}/> {t("opportunityBannerEyebrow")}</span><h2>{t("opportunityBannerTitle")}</h2><p>{t("opportunityBannerDescription")}</p></div><div className="banner-stats"><strong>18</strong><span>{t("openNow")}</span><strong>6</strong><span>{t("closingSoon")}</span></div></div>
    <div className="listing-toolbar"><div className="filter-pills"><Filter size={16}/>{filters.map((item) => <button key={item.id} className={filter === item.id ? "filter-active" : ""} onClick={() => setFilter(item.id)}>{item.label}</button>)}</div><span className="result-count">{t("opportunitiesCount", { count: formatNumber(items.length) })}</span></div>
    {search && <p className="search-status">{t("searchResults")}: <strong>{search}</strong></p>}
    {items.length ? <div className="opportunity-list">{items.map((item, index) => {
                const isPublishedScholarship = "applicationUrl" in item;
                const title = isPublishedScholarship ? item.title : t(item.titleKey);
                const titleId = isPublishedScholarship ? item.id : item.titleKey;
                const location = isPublishedScholarship ? item.country : t(item.locationKey);
                const deadline = formatDate(isPublishedScholarship ? new Date(`${item.deadline}T12:00:00`) : item.deadline, { month: "short", day: "numeric", year: "numeric" });
                const isSaved = saved.includes(titleId);
                const applicationUrl = isPublishedScholarship ? getSafeExternalUrl(item.applicationUrl) : null;
                return <article className="opportunity-row" key={titleId}><span className={`opportunity-logo logo-${index % 4}`}>{isPublishedScholarship && item.imageDataUrl ? <img className="opportunity-custom-image" src={item.imageDataUrl} alt=""/> : <OpportunityIcon type={item.typeId}/>}</span><div className="opportunity-main"><span className="tag">{t(item.typeKey)}</span><h3>{title}</h3><p>{location} <span>·</span> {item.organization}</p>{isPublishedScholarship && <UserScholarshipDetails scholarship={item}/>}</div><div className="deadline"><small>{t("deadline")}</small><strong>{deadline}</strong></div><button className={`bookmark-button ${isSaved ? "bookmark-saved" : ""}`} aria-label={t("saveOpportunityNamed", { title })} onClick={() => toggleSaved(titleId)}><Bookmark size={18} fill={isSaved ? "currentColor" : "none"}/></button>{applicationUrl ? <a className="button button-primary" href={applicationUrl} target="_blank" rel="noopener noreferrer">{t("applyNow")} <ArrowRight size={15}/></a> : <span className="application-link-unavailable" role="note">{t("applicationLinkUnavailable")}</span>}</article>;
            })}</div> : <div className="empty-state"><Search size={28}/><h3>{t("noResults")}</h3></div>}
  </div>;
}
function UserScholarshipDetails({ scholarship }) {
    const { t } = useTranslation("user");
    const officialUrl = getSafeExternalUrl(scholarship.officialUrl);
    return <details className="user-scholarship-details">
    <summary>{t("scholarship.details")}</summary>
    <div><p><strong>{t("scholarship.description")}:</strong> {scholarship.description}</p><p><strong>{t("scholarship.eligibility")}:</strong> {scholarship.eligibility}</p>
      <dl><div><dt>{t("scholarship.studyLevel")}</dt><dd>{t(`scholarship.${scholarship.studyLevel === "Undergraduate" ? "undergraduate" : scholarship.studyLevel === "Masters" ? "masters" : "phd"}`)}</dd></div><div><dt>{t("scholarship.field")}</dt><dd>{scholarship.fieldOfStudy}</dd></div><div><dt>{t("scholarship.funding")}</dt><dd>{t(`scholarship.${scholarship.fundingType.toLowerCase()}`)}</dd></div><div><dt>{t("scholarship.opening")}</dt><dd>{formatDate(new Date(`${scholarship.openingDate}T12:00:00`), { month: "short", day: "numeric", year: "numeric" })}</dd></div></dl>
      {officialUrl && <a href={officialUrl} target="_blank" rel="noopener noreferrer">{t("scholarship.officialWebsite")} <ArrowRight size={13}/></a>}
    </div>
  </details>;
}
function InnovationPage({ openModal }) {
    const { t } = useTranslation();
    return <div className="page-stack">
    <div className="feature-banner innovation-banner"><div><span className="welcome-kicker"><Lightbulb size={15}/> {t("ideasChangeEverything")}</span><h2>{t("innovationBannerTitle")}</h2><p>{t("innovationBannerDescription")}</p><button className="button button-gold" onClick={() => openModal("founder-journey")}>{t("startFounderJourney")} <ArrowRight size={15}/></button></div><div className="innovation-graphic"><span>{t("idea")}</span><Lightbulb size={62}/><small>→ {t("impact")}</small></div></div>
    <SectionHeading eyebrow={t("madeByWomen")} title={t("meetBuilders")} action={t("allStories")} onAction={() => openModal("founder-stories")}/>
    <div className="founder-grid">{[
            { name: "Mimi’s Harvest", categoryKey: "founderAgriculture", descriptionKey: "founderMimiDescription", initials: "MH", tone: "gold" },
            { name: "Tena Health", categoryKey: "founderHealth", descriptionKey: "founderTenaDescription", initials: "TH", tone: "rose" },
            { name: "SheCodes Ethiopia", categoryKey: "founderEducation", descriptionKey: "founderSheCodesDescription", initials: "SC", tone: "blue" },
        ].map((founder) => <article className="panel founder-card" key={founder.name}><div className={`founder-cover cover-${founder.tone}`}><span className={`founder-monogram avatar-${founder.tone}`}>{founder.initials}</span><span className="founder-label">{t("founderStory")}</span></div><div className="founder-body"><span className="eyebrow">{t(founder.categoryKey)}</span><h3>{founder.name}</h3><p>{t(founder.descriptionKey)}</p><button className="text-button" onClick={() => openModal({ kind: "founder-story", ...founder })}>{t("readTheirStory")} <ArrowRight size={15}/></button></div></article>)}</div>
    <section className="panel challenge-card"><div className="challenge-icon"><Lightbulb size={25}/></div><div><span className="eyebrow">2027 · {t("openCall")}</span><h3>{t("innovationChallenge")}</h3><p>{t("challengeDescription")}</p></div><button className="button button-primary" onClick={() => openModal("innovation-challenge")}>{t("exploreChallenge")} <ArrowRight size={15}/></button></section>
  </div>;
}
function ExtensionPage({ title, description, showToast }) {
    const { t } = useTranslation();
    return <div className="page-stack"><div className="extension-hero"><div className="extension-hero-mark"><Sparkles size={29}/></div><div><span className="eyebrow">{t("growWithSafeher")}</span><h2>{title}</h2><p>{description}</p></div></div><SectionHeading eyebrow={t("journeyYourWay")} title={t("starterHeading")}/><div className="starter-grid">{[
            { icon: GraduationCap, titleKey: "guidedPathway", textKey: "guidedPathwayCopy" },
            { icon: HeartHandshake, titleKey: "findYourPeople", textKey: "findYourPeopleCopy" },
            { icon: BriefcaseBusiness, titleKey: "nextStep", textKey: "nextStepCopy" },
        ].map(({ icon: Icon, titleKey, textKey }) => <article className="panel starter-card" key={titleKey}><Icon size={22}/><h3>{t(titleKey)}</h3><p>{t(textKey)}</p><button className="text-button" onClick={() => showToast(t("openNamedItem", { name: t(titleKey) }))}>{t("explore")} <ArrowRight size={15}/></button></article>)}</div></div>;
}
function StudentsPage({ showToast }) {
    const { t } = useTranslation();
    return <div className="page-stack"><section className="panel"><SectionHeading eyebrow={t("peopleProgress")} title={t("students")} action={t("filter")} onAction={() => showToast(t("showingActiveStudents"))}/><div className="table-scroll"><table><thead><tr><th>{t("studentColumn")}</th><th>{t("learningPathColumn")}</th><th>{t("progressColumn")}</th><th>{t("nextSessionColumn")}</th><th /></tr></thead><tbody>{mentorStudents.map((student) => <tr key={student.name}><td><span className="table-member"><span className={`avatar avatar-${student.tone}`}>{student.initials}</span><strong>{student.name}</strong></span></td><td>{t(student.focusKey)}</td><td><div className="table-progress"><span className="progress-track"><span style={{ width: `${student.progress}%` }}/></span>{formatNumber(student.progress)}%</div></td><td>{formatDate(student.nextAt, { month: "short", day: "numeric", year: "numeric" })} · {formatTime(student.nextAt)}</td><td><button className="icon-button small-icon" aria-label={t("viewStudent", { name: student.name })} onClick={() => showToast(t("profileFor", { name: student.name }))}><MoreHorizontal size={18}/></button></td></tr>)}</tbody></table></div></section></div>;
}
function AdminUsersPage({ search, openModal, showToast }) {
    const { t } = useTranslation();
    const users = [
        { name: "Mekdes Abebe", email: "mekdes.a@example.org", institution: "Addis Ababa University", role: "Student", status: "Active", initials: "MA" },
        { name: "Hana Tadesse", email: "hana.t@example.org", institution: "Bahir Dar University", role: "Mentor", status: "Active", initials: "HT" },
        { name: "Selam Kassa", email: "selam.k@example.org", institution: "Hawassa University", role: "Student", status: "Pending", initials: "SK" },
        { name: "Rahel Girma", email: "rahel.g@example.org", institution: "Adama Science University", role: "Mentor", status: "Active", initials: "RG" },
    ].filter((user) => `${user.name} ${user.email} ${user.institution} ${user.role}`.toLowerCase().includes(search.toLowerCase()));
    return <div className="page-stack"><section className="panel admin-table-panel"><div className="section-heading"><div><span className="eyebrow">{t("memberDirectory")}</span><h2>{t("users")}</h2></div><button className="button button-primary" onClick={() => openModal("invite")}><Plus size={15}/> {t("inviteMember")}</button></div><div className="table-scroll"><table><thead><tr><th>{t("memberColumn")}</th><th>{t("institutionColumn")}</th><th>{t("roleColumn")}</th><th>{t("statusColumn")}</th><th>{t("accountColumn")}</th><th /></tr></thead><tbody>{users.map((user, index) => <tr key={user.email}><td><span className="table-member"><span className={`avatar avatar-${index % 2 ? "rose" : "lilac"}`}>{user.initials}</span><span><strong>{user.name}</strong><small className="table-subtext">{user.email}</small></span></span></td><td>{user.institution}</td><td>{user.role === "Student" ? t("roleUser") : t("mentor")}</td><td><span className={`status-pill status-${user.status === "Active" ? "approved" : "review"}`}>{t(user.status.toLowerCase())}</span></td><td>{t("member")}</td><td><button className="icon-button small-icon" aria-label={t("memberManage", { name: user.name })} onClick={() => showToast(t("memberRecordOpened", { name: user.name }))}><MoreHorizontal size={18}/></button></td></tr>)}</tbody></table></div>{!users.length && <div className="empty-state"><Search size={25}/><h3>{t("noResults")}</h3></div>}</section></div>;
}
function MentorsPage({ search, openModal, showToast }) {
    const { t } = useTranslation();
    const rows = [
        { name: "Hana Tadesse", expertiseKey: "expertisePublicHealth", institution: "Bahir Dar University", statusKey: "verified", initials: "HT" },
        { name: "Mekdes Abebe", expertiseKey: "expertiseDataScience", institution: "Addis Ababa University", statusKey: "verified", initials: "MA" },
        { name: "Sara Tadesse", expertiseKey: "expertiseResearch", institution: "Hawassa University", statusKey: "underReview", initials: "ST" },
    ].filter((mentor) => `${mentor.name} ${t(mentor.expertiseKey)} ${mentor.institution}`.toLowerCase().includes(search.toLowerCase()));
    return <div className="page-stack"><section className="panel admin-table-panel"><div className="section-heading"><div><span className="eyebrow">{t("mentorNetwork")}</span><h2>{t("mentorDirectory")}</h2></div><button className="button button-primary" onClick={() => openModal("invite")}><Plus size={15}/> {t("inviteMentor")}</button></div><div className="table-scroll"><table><thead><tr><th>{t("mentorColumn")}</th><th>{t("expertiseColumn")}</th><th>{t("institutionColumn")}</th><th>{t("statusColumn")}</th><th /></tr></thead><tbody>{rows.map((mentor, index) => <tr key={mentor.name}><td><span className="table-member"><span className={`avatar avatar-${index === 1 ? "gold" : "lilac"}`}>{mentor.initials}</span><strong>{mentor.name}</strong></span></td><td>{t(mentor.expertiseKey)}</td><td>{mentor.institution}</td><td><span className="status-pill status-approved">{t(mentor.statusKey)}</span></td><td><button className="icon-button small-icon" aria-label={t("mentorManage", { name: mentor.name })} onClick={() => showToast(t("mentorProfileOpened", { name: mentor.name }))}><MoreHorizontal size={18}/></button></td></tr>)}</tbody></table></div>{!rows.length && <div className="empty-state"><Search size={25}/><h3>{t("noMentorsSearch")}</h3></div>}</section></div>;
}
function InstitutionsPage({ search, showToast }) {
    const { t } = useTranslation();
    const rows = [
        { name: "Addis Ababa University", region: "Addis Ababa", members: 2840, programsKey: "programsAcademicCareerSafety", initials: "AA" },
        { name: "Bahir Dar University", region: "Amhara", members: 1620, programsKey: "programsAcademicScholarships", initials: "BD" },
        { name: "Hawassa University", region: "Sidama", members: 1180, programsKey: "programsAcademicInnovation", initials: "HU" },
    ].filter((institution) => `${institution.name} ${institution.region} ${t(institution.programsKey)}`.toLowerCase().includes(search.toLowerCase()));
    return <div className="page-stack"><section className="panel admin-table-panel"><div className="section-heading"><div><span className="eyebrow">{t("nationalPartnerNetwork")}</span><h2>{t("universityDirectory")}</h2></div><button className="button button-primary" onClick={() => showToast(t("institutionOnboardingOpened"))}><Plus size={15}/> {t("addInstitution")}</button></div><div className="table-scroll"><table><thead><tr><th>{t("institutionColumn")}</th><th>{t("regionColumn")}</th><th>{t("membersColumn")}</th><th>{t("connectedPrograms")}</th><th /></tr></thead><tbody>{rows.map((institution) => <tr key={institution.name}><td><span className="table-member"><span className="avatar avatar-gold">{institution.initials}</span><strong>{institution.name}</strong></span></td><td>{institution.region}</td><td>{formatNumber(institution.members)}</td><td>{t(institution.programsKey)}</td><td><button className="icon-button small-icon" aria-label={t("viewInstitution", { name: institution.name })} onClick={() => showToast(t("institutionProfileOpened", { name: institution.name }))}><ArrowRight size={16}/></button></td></tr>)}</tbody></table></div>{!rows.length && <div className="empty-state"><Search size={25}/><h3>{t("noInstitutionsSearch")}</h3></div>}</section></div>;
}
function SessionsPage({ showToast }) {
    const { t } = useTranslation();
    return <div className="page-stack"><div className="session-list">{mentorStudents.map((student, index) => <article className="panel session-detail" key={student.name}><span className={`session-date date-${index % 2}`}><b>{formatDate(student.nextAt, { day: "numeric" })}</b><small>{formatDate(student.nextAt, { month: "short" }).toUpperCase()}</small></span><div className="session-detail-main"><span className="eyebrow">{t(index === 0 ? "sessionUpcomingThisWeek" : "sessionThisWeek", { duration: t("sessionDuration", { count: 45, formattedCount: formatNumber(45) }) })}</span><h3>{t(index === 0 ? "academicCheckin" : "careerPlanning")}</h3><p>{student.name} · {t(student.focusKey)}</p><span className="session-time"><Clock3 size={14}/> {formatDate(student.nextAt, { weekday: "short", month: "short", day: "numeric" })} · {formatTime(student.nextAt)}</span></div><button className="button button-outline" onClick={() => showToast(t("sessionLinkCopied", { name: student.name }))}>{t("sessionDetails")} <ArrowRight size={15}/></button></article>)}</div></div>;
}
function MaterialsPage({ showToast }) {
    const { t } = useTranslation();
    return <div className="page-stack"><div className="material-toolbar"><p>{t("shareResourcesCopy")}</p><button className="button button-primary" onClick={() => showToast(t("addMaterialFormOpened"))}><Plus size={16}/> {t("addMaterial")}</button></div><div className="material-grid">{[
            ["materialResearchGuide", "pdfGuide", "2026-06-12"],
            ["materialPython", "tutorialMeta", "2026-06-08"],
            ["materialLeadership", "workshopMeta", "2026-05-29"],
        ].map(([titleKey, metaKey, date], index) => <article className="panel material-card" key={titleKey}><span className={`material-icon material-${index}`}><FileText size={23}/></span><span className="eyebrow">{t(metaKey)}</span><h3>{t(titleKey)}</h3><p>{t("updatedOn", { date: formatDate(date, { month: "short", day: "numeric" }) })}</p><button className="text-button" onClick={() => showToast(t("openMaterial", { title: t(titleKey) }))}>{t("seeDetails")} <ArrowRight size={15}/></button></article>)}</div></div>;
}
function SettingsPage({ showToast, openModal, profile }) {
    const { t } = useTranslation();
    const initials = profile.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
    return <div className="settings-layout"><section className="panel settings-card"><span className="avatar avatar-gold settings-avatar">{initials}</span><span className="eyebrow">{t("yourProfile")}</span><h2>{profile.name}</h2><p>{t("fieldComputerScience")} · {profile.university}</p><div className="settings-details"><span><small>{t("email")}</small><b>{profile.email}</b></span><span><small>{t("memberSince")}</small><b>{t("memberSinceDate")}</b></span><span><small>{t("interests")}</small><b>{t("profileInterests")}</b></span></div><button className="button button-outline" onClick={() => openModal("profile")}>{t("editProfile")} <ArrowRight size={15}/></button></section><section className="panel settings-card"><span className="eyebrow">{t("preferences")}</span><h3>{t("makeSafeherYours")}</h3><PreferenceToggle titleKey="learningReminders" detailKey="learningReminderDesc"/><PreferenceToggle titleKey="opportunityAlerts" detailKey="opportunityAlertsDesc"/><PreferenceToggle titleKey="communityUpdates" detailKey="communityUpdatesDesc"/><button className="button button-primary" onClick={() => showToast(t("preferencesSaved"))}>{t("savePreferences")}</button></section></div>;
}
function PreferenceToggle({ titleKey, detailKey }) {
    const [enabled, setEnabled] = useState(true);
    const { t } = useTranslation();
    return <div className="preference-row"><div><strong>{t(titleKey)}</strong><small>{t(detailKey)}</small></div><button className={`toggle ${enabled ? "toggle-on" : ""}`} aria-label={t(titleKey)} aria-pressed={enabled} onClick={() => setEnabled(!enabled)}><span /></button></div>;
}
const landingPillarImages = {
    academic: "/images/home/academic.webp",
    protect: "/images/home/protect.webp",
    opportunities: "/images/home/opportunities.webp",
    innovation: "/images/home/innovation.webp",
};
function LandingPage({ go, openAuth }) {
    const { t } = useTranslation();
    return <div className="landing-page">
    <header className="landing-header"><SafeherLogo className="landing-brand" imageClassName="landing-brand-mark" onClick={() => go("/")}/><nav><button onClick={() => document.getElementById("pillars")?.scrollIntoView({ behavior: "smooth" })}>{t("homePillars")}</button><button onClick={() => document.getElementById("about")?.scrollIntoView({ behavior: "smooth" })}>{t("homeMission")}</button></nav><div className="landing-actions"><LanguagePicker /><button className="button button-outline" onClick={openAuth}>{t("signIn")}</button><button className="button button-primary" onClick={() => go("/create-account")}>{t("createAccount")} <ArrowRight size={15}/></button></div></header>
    <main>
      <section className="landing-hero"><div className="landing-hero-copy"><span className="landing-label"><span /> {t("homePlatformLabel")}</span><h1>{t("welcome")}</h1><p>{t("slogan")}</p><div className="landing-hero-buttons"><button className="button button-gold" onClick={() => go("/create-account")}>{t("getStarted")} <ArrowRight size={16}/></button><button className="button button-ghost-light" onClick={() => document.getElementById("pillars")?.scrollIntoView({ behavior: "smooth" })}>{t("learnMore")}</button></div><div className="landing-proof"><span className="proof-avatars"><i>H</i><i>S</i><i>M</i><i>+</i></span><span>{t("buildingBrighterFutures")}<br /><b>{t("togetherAcrossEthiopia")}</b></span></div></div><div className="landing-art"><div className="landing-glow"/><div className="hero-portrait"><img src="/images/home/hero-safher-tigi.jpg" alt={t("heroPortraitAlt")}/></div><div className="hero-sun"/><div className="hero-note"><span className="hero-note-icon"><Heart size={16} fill="currentColor"/></span><span><b>{t("herVoiceChoice")}</b><small>{t("herFutureLimitless")}</small></span></div><div className="hero-floating">✦</div><span className="hero-vertical-copy">{t("ethiopiaTogether")}</span></div><div className="landing-hero-bottom"><span>{t("addisAbaba")}</span><span>09°01' N · 38°45' E</span><span>01 — 04 / {t("fourPillars")}</span></div></section>
      <section className="landing-intro" id="about"><div className="intro-mark">✳</div><span className="eyebrow">{t("moreThanPlatform")}</span><h2>{t("strongerFuture")}<br /><em>{t("weBuildTogether")}</em></h2><p>{t("landingMission")}</p><div className="intro-values"><span><b>01</b> {t("learnWithoutLimits")}</span><span><b>02</b> {t("leadWithConfidence")}</span><span><b>03</b> {t("thriveTogether")}</span></div></section>
      <section className="landing-pillars" id="pillars"><div className="landing-section-heading"><div><span className="eyebrow">{t("fourPillarsCommunity")}</span><h2>{t("roomToGrow")}<br /><em>{t("spaceToBecome")}</em></h2></div><p>{t("everythingToMoveForward")}</p></div><div className="landing-pillar-grid">{pillars.map((pillar, index) => { const Icon = pillar.icon; return <button key={pillar.id} className={`landing-pillar pillar-${pillar.color}`} onClick={() => go("/sign-in")}><span className="landing-pillar-image"><img src={landingPillarImages[pillar.id]} alt="" aria-hidden="true" loading="lazy" decoding="async"/><span className="landing-pillar-image-shade"/><span className="landing-pillar-number">0{index + 1}</span><span className="landing-pillar-icon"><Icon size={21}/></span></span><span className="landing-pillar-body"><span className="landing-pillar-title" role="heading" aria-level={3}>{t(pillar.titleKey)}</span><span className="landing-pillar-description">{t(pillar.descriptionKey)}</span><span className="pillar-cta">{t("exploreThisPillar")} <ArrowRight size={15}/></span></span></button>; })}</div><p className="preview-notice"><ShieldCheck size={15}/> {t("publicPillarPreviews")}</p></section>
      <section className="landing-closing"><div><span className="welcome-kicker">{t("storyStillWritten")}</span><h2>{t("rightSupportQuestion")}<br />{t("rightSupportQuestionEnd")}</h2><p>{t("joinCommunity")}</p><button className="button button-gold" onClick={() => go("/create-account")}>{t("findNextStep")} <ArrowRight size={16}/></button></div><div className="closing-art"><span>{t("herFutureIsNow")}</span><div className="closing-sun"/></div></section>
    </main>
    <footer className="landing-footer"><SafeherLogo className="landing-footer-brand" imageClassName="landing-footer-mark" onClick={() => go("/")}/><span className="landing-footer-copyright">{t("copyrightEthiopia")}</span><span className="landing-footer-slogan">{t("slogan")}</span><span><button onClick={() => go("/sign-in")}>{t("memberSignIn")} <ArrowRight size={13}/></button></span></footer>
  </div>;
}
function AuthPage({ mode, application, onSignedIn, go }) {
    const { t } = useTranslation();
    const role = mode === "signup" ? "user" : application;
    const [errorKey, setErrorKey] = useState("");
    const [busy, setBusy] = useState(false);
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
    const [universities, setUniversities] = useState(readSafeherUniversities);
    const signUp = mode === "signup";
    useEffect(() => {
        const syncUniversities = () => setUniversities(readSafeherUniversities());
        window.addEventListener(safeherUniversityEvent, syncUniversities);
        window.addEventListener("storage", syncUniversities);
        return () => {
            window.removeEventListener(safeherUniversityEvent, syncUniversities);
            window.removeEventListener("storage", syncUniversities);
        };
    }, []);
    const submit = async (event) => {
        event.preventDefault();
        setErrorKey("");
        const formData = new FormData(event.currentTarget);
        const email = String(formData.get("email") || "");
        const name = String(formData.get("name") || "");
        const password = String(formData.get("password") || "");
        const confirmPassword = String(formData.get("confirmPassword") || "");
        const universityId = String(formData.get("universityId") || "");
        if (signUp && !name.trim()) {
            setErrorKey("nameRequiredError");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setErrorKey("validEmailError");
            return;
        }
        if (password.length < 8) {
            setErrorKey("passwordRequiredError");
            return;
        }
        if (signUp && password !== confirmPassword) {
            setErrorKey("passwordMismatchError");
            return;
        }
        if (signUp) {
            const university = universities.find((item) => item.id === universityId);
            if (!university) {
                setErrorKey("universityRequiredError");
                return;
            }
        }
        setBusy(true);
        try {
            if (signUp) {
                const university = universities.find((item) => item.id === universityId);
                const account = await createDemoAccount({
                    name: name.trim(),
                    email,
                    password,
                    institution: university.name,
                    universityId: university.id,
                    role: "user",
                    status: "active",
                });
                onSignedIn(account);
                return;
            }
            const candidate = findDemoAccountByEmail(email);
            if (candidate?.role === role && candidate.status !== "active") {
                setErrorKey("inactiveAccountError");
                return;
            }
            const account = await authenticateDemoAccount(email, password, role);
            if (!account) {
                setErrorKey("invalidCredentialsError");
                return;
            }
            onSignedIn(account);
        }
        catch (error) {
            setErrorKey(error instanceof Error && error.message === "DUPLICATE_EMAIL"
                ? "duplicateEmailError"
                : "registrationUnavailableError");
        }
        finally {
            setBusy(false);
        }
    };
    return <div className="auth-page"><div className="auth-visual"><SafeherLogo className="auth-brand" onClick={() => go("/")}/><div className="auth-visual-content"><span className="welcome-kicker">{t("authWelcomeKicker")}</span><h1>{t("authHeadline")}<br /><em>{t("authHeadlineEmphasis")}</em></h1><p>{t("slogan")}</p></div><div className="auth-visual-bottom"><span>{t("ethiopiaYear")}</span><span>{t("togetherCounter")}</span></div><div className="auth-deco-circle"/></div><div className="auth-main"><LanguagePicker /><div className="auth-form-wrap"><button className="back-link" onClick={() => go("/")}><ChevronLeft size={16}/> {t("backToSafeher")}</button><span className="eyebrow">{signUp ? t("authSignupEyebrow") : t("authSigninEyebrow")}</span><h2>{signUp ? t("createAccount") : t("welcomeBack")}</h2><p className="auth-subtitle">{signUp ? t("accountSub") : t("signInSub")}</p><form onSubmit={submit} noValidate className="auth-form">
        {signUp && <label>{t("fullName")}<input name="name" required placeholder={t("nameExample")} autoComplete="name"/></label>}
        <label>{t("email")}<input type="email" name="email" required placeholder="you@example.org" autoComplete="email" defaultValue={signUp ? "" : "abeba@example.org"}/></label>
        <label>{t("password")}<span className="password-input-wrap"><input type={passwordVisible ? "text" : "password"} name="password" minLength={8} required placeholder={t("passwordHint")} autoComplete={signUp ? "new-password" : "current-password"}/><button type="button" className="password-visibility-toggle" aria-label={passwordVisible ? t("hidePassword") : t("showPassword")} aria-pressed={passwordVisible} onClick={() => setPasswordVisible((visible) => !visible)}>{passwordVisible ? <EyeOff size={16}/> : <Eye size={16}/>}</button></span></label>
        {signUp && <label>{t("confirmPassword")}<span className="password-input-wrap"><input type={confirmPasswordVisible ? "text" : "password"} name="confirmPassword" minLength={8} required placeholder={t("passwordHint")} autoComplete="new-password"/><button type="button" className="password-visibility-toggle" aria-label={confirmPasswordVisible ? t("hidePassword") : t("showPassword")} aria-pressed={confirmPasswordVisible} onClick={() => setConfirmPasswordVisible((visible) => !visible)}>{confirmPasswordVisible ? <EyeOff size={16}/> : <Eye size={16}/>}</button></span></label>}
        {signUp && <label>{t("university")}<span className="select-wrap"><select name="universityId" required defaultValue="" disabled={!universities.length}><option value="" disabled>{t("selectUniversity")}</option>{universities.map((university) => <option key={university.id} value={university.id}>{university.name}</option>)}</select><ChevronDown size={15}/></span>{!universities.length && <small className="form-help" role="status">{t("noActiveUniversities")}</small>}</label>}
        <label>{t("role")}<span className="select-wrap"><select value={role} disabled><option value={role}>{role === "user" ? t("roleUser") : t(role)}</option></select><ChevronDown size={15}/></span></label>
        {errorKey && <p className="form-error" role="alert">{t(errorKey)}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? t("oneMoment") : signUp ? t("createAccount") : t("signIn")} <ArrowRight size={16}/></button>
      </form><div className="demo-notice"><ShieldCheck size={16}/><span><strong>{t("demoExperience")}</strong><br />{t("demoNotice")}</span></div><p className="auth-switch">{signUp ? t("haveAccount") : t("noAccount")} <button onClick={() => {
            if (signUp)
                go("/sign-in");
            else if (application !== "user")
                entryFor("user", "/create-account");
            else
                go("/create-account");
        }}>{signUp ? t("signIn") : t("createAccount")}</button></p></div><span className="auth-copyright">© 2026 SAFEHER · {t("slogan")}</span></div></div>;
}
function Modal({ type, close, showToast, profile, onProfileSave }) {
    const { t } = useTranslation();
    const [submitted, setSubmitted] = useState(false);
    const [invalidForm, setInvalidForm] = useState(false);
    const report = type === "report";
    const founderStory = typeof type === "object" && type?.kind === "founder-story";
    const detailType = typeof type === "string" ? type : "";
    const title = report ? t("startReport")
        : detailType === "new-session" ? t("scheduleMentorshipSession")
            : detailType === "new-material" ? t("addMaterial")
                : detailType === "invite" ? t("inviteMemberTitle")
                    : detailType === "profile" ? t("editProfile")
                        : founderStory ? type.name
                            : detailType === "founder-journey" ? t("startFounderJourney")
                                : detailType === "founder-stories" ? t("meetBuilders")
                                    : detailType === "innovation-challenge" ? t("innovationChallenge")
                                        : t("yourProfile");
    const handleSubmit = (event) => {
        event.preventDefault();
        if (!event.currentTarget.checkValidity()) {
            setInvalidForm(true);
            return;
        }
        setInvalidForm(false);
        if (detailType === "profile") {
            const data = new FormData(event.currentTarget);
            onProfileSave?.({
                name: String(data.get("name") || "").trim(),
                email: String(data.get("email") || "").trim(),
            });
            close();
            showToast(t("changesSaved"));
            return;
        }
        if (report) {
            setSubmitted(true);
            return;
        }
        close();
        showToast(type === "new-session" ? t("mentorshipSessionScheduled") : type === "new-material" ? t("learningMaterialAdded") : t("changesSaved"));
    };
    return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget)
        close(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><span className="eyebrow">{report ? t("confidentialSpace") : t("workspace")}</span><h2 id="modal-title">{title}</h2></div><button className="icon-button" onClick={close} aria-label={t("closeDialog")}><X size={20}/></button></div>
    {submitted ? <div className="report-confirmation"><span><Check size={24}/></span><h3>{t("reportReceived")}</h3><p>{t("reportDisclaimer")}</p><button className="button button-primary" onClick={close}>{t("close")}</button></div> : <form onSubmit={handleSubmit} noValidate className="modal-form">
      {report ? <><div className="demo-warning"><ShieldCheck size={17}/><span>{t("reportDisclaimer")} {t("emergencyServiceNotice")}</span></div><label>{t("reportType")}<select required defaultValue=""><option value="" disabled>{t("selectSupportTopic")}</option><option>{t("personalSafety")}</option><option>{t("harassmentDiscrimination")}</option><option>{t("wellbeingEmotionalSupport")}</option><option>{t("academicWorkplaceConcern")}</option><option>{t("otherSupport")}</option></select></label><label>{t("details")}<textarea rows={4} placeholder={t("reportPlaceholder")}/></label><label className="checkbox-line"><input type="checkbox"/> {t("anonymous")}</label></>
                : detailType === "profile" ? <><label>{t("fullName")}<input name="name" required defaultValue={profile?.name || ""}/></label><label>{t("emailAddress")}<input name="email" type="email" required defaultValue={profile?.email || ""}/></label></>
                : founderStory ? <div className="profile-modal-info"><h3>{type.name}</h3><p>{t(type.categoryKey)}</p><p>{t(type.descriptionKey)}</p></div>
                : detailType === "founder-journey" ? <div className="profile-modal-info"><h3>{t("innovationChallenge")}</h3><p>{t("challengeDescription")}</p></div>
                : detailType === "founder-stories" ? <div className="profile-modal-info"><h3>{t("madeByWomen")}</h3><p>{t("founderMimiDescription")}</p><p>{t("founderTenaDescription")}</p><p>{t("founderSheCodesDescription")}</p></div>
                : detailType === "innovation-challenge" ? <div className="profile-modal-info"><h3>{t("innovationChallenge")}</h3><p>{t("challengeDescription")}</p></div>
                : type === "new-session" ? <><label>{t("student")}<select required defaultValue=""><option value="" disabled>{t("selectStudent")}</option>{mentorStudents.map((student) => <option key={student.name}>{student.name}</option>)}</select></label><label>{t("sessionTopic")}<input required placeholder={t("sessionTopicPlaceholder")}/></label><div className="form-pair"><label>{t("dateLabel")}<input type="date" required/></label><label>{t("timeLabel")}<input type="time" required/></label></div></>
                    : type === "new-material" ? <><label>{t("resourceTitle")}<input required placeholder={t("resourceTitlePlaceholder")}/></label><label>{t("category")}<select><option>{t("categoryAcademic")}</option><option>{t("categoryLeadership")}</option><option>{t("categoryTechnology")}</option></select></label><label>{t("shortDescription")}<textarea rows={3} placeholder={t("whatStudentsLearn")}/></label><label>{t("resourceLink")}<input type="url" placeholder="https://"/></label></>
                        : type === "invite" ? <><label>{t("emailAddress")}<input type="email" required placeholder="name@example.org"/></label><label>{t("memberRole")}<select><option>{t("roleUser")}</option><option>{t("mentor")}</option></select></label></>
                            : <div className="profile-modal-info"><span className="avatar avatar-gold settings-avatar">A</span><h3>Abeba Tesfaye</h3><p>abeba@example.org</p><p>{t("fieldComputerScience")} · Addis Ababa University</p></div>}
      {invalidForm && <p className="form-error" role="alert">{t("completeRequiredFields")}</p>}<div className="modal-actions">{report && <button type="button" className="button button-outline" onClick={close}>{t("cancel")}</button>}<button type="submit" className="button button-primary">{report ? t("submit") : type === "profile" ? t("close") : t("save")} {!report && <ArrowRight size={15}/>}</button></div>
    </form>}</section></div>;
}
function Toast({ message }) {
    return <div className="toast" role="status" aria-live="polite"><span><Check size={15}/></span>{message}</div>;
}
