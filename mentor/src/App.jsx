import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Building2, CalendarDays, Check, ClipboardCheck, Clock3, FileText, GraduationCap, LogOut, MessageCircle, MoreHorizontal, Plus, Search, Send, ShieldCheck, Sparkles, Users, Video, X, } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DashboardHeader, SafeherLogo } from "@safeher/ui";
import i18n, { changeLanguage, formatDate, formatNumber, formatTime, supportedLanguages } from "@safeher/i18n";
import { SafeherApiError, clearLegacyDemoAuthStorage, fetchCurrentMentorProfile, fetchCurrentUserProfile, fetchPrivateFileUrl, restoreAuthSession, signInWithPassword, signOutSession, updateCurrentMentorProfile, updateCurrentUserProfile, uploadProfileImage } from "@safeher/utils";
import { initialAssessments, initialConversations, initialCourses, initialLessons, initialMaterials, initialNotifications, initialSessions, initialStudents, } from "./mentor-data";
import { isMentorPath, mentorNavigation, mentorPath, sectionFromPath } from "./routes";
import { mentorTranslations } from "./mentor-translations";
import "./dashboards/mentor/mentor.css";
import "../../packages/ui/src/styles.css";
import "./mentor-app.css";
const languageNames = {
    en: "English",
    am: "Amharic",
    ti: "Tigrinya",
    om: "Afan Oromo",
    so: "Somali",
};
const newId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
for (const language of supportedLanguages) {
    i18n.addResourceBundle(language, "mentor", mentorTranslations[language], true, true);
}
function routeFromLocation() {
    const { pathname } = window.location;
    if (pathname.endsWith("/sign-in"))
        return "sign-in";
    if (pathname.endsWith("/create-account"))
        return "create-account";
    return sectionFromPath(pathname);
}
export function App() {
    const { t: mt, i18n } = useTranslation("mentor");
    const { t } = useTranslation();
    const [currentPath, setCurrentPath] = useState(() => window.location.pathname);
    const [authUser, setAuthUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [authBusy, setAuthBusy] = useState(false);
    const [authError, setAuthError] = useState("");
    const [profileImageUrl, setProfileImageUrl] = useState("");
    const [profileFileId, setProfileFileId] = useState("");
    const [profileLoadError, setProfileLoadError] = useState("");
    const role = authUser?.roles?.includes("mentor") ? "mentor" : null;
    const email = authUser?.email || "";
    const demoAccountStatus = authUser?.status;
    const mentorName = authUser?.fullName || "";
    const assignedUniversity = authUser?.universityId
        ? { id: authUser.universityId, name: authUser.universityName || "" }
        : null;
    const [search, setSearch] = useState("");
    const [mobileNav, setMobileNav] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [toast, setToast] = useState("");
    const [modal, setModal] = useState(null);
    const [selectedStudent, setSelectedStudent] = useState("");
    const [expandedAssessment, setExpandedAssessment] = useState("");
    const [assessmentKind, setAssessmentKind] = useState("quiz");
    const [activeConversation, setActiveConversation] = useState("student-1");
    const [studentFilter, setStudentFilter] = useState("all");
    const [reviewFilter, setReviewFilter] = useState("all");
    const [courses, setCourses] = useState(initialCourses);
    const [lessons, setLessons] = useState(initialLessons);
    const [materials, setMaterials] = useState(initialMaterials);
    const [assessments, setAssessments] = useState(initialAssessments);
    const [sessions, setSessions] = useState(initialSessions);
    const [conversations, setConversations] = useState(initialConversations);
    const [notifications, setNotifications] = useState(initialNotifications);
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [sessionReminders, setSessionReminders] = useState(true);
    const [compactDisplay, setCompactDisplay] = useState(false);
    const [profile, setProfile] = useState({
        name: "",
        university: "",
        department: "",
        bio: "",
        qualifications: "",
        expertise: "",
        subjects: "",
        experience: "",
        links: "",
    });
    const route = routeFromLocation();
    const activeSection = (route && route !== "sign-in" && route !== "create-account" ? route : "dashboard");
    const navigate = (path) => {
        const destination = path.startsWith("/")
            ? `${import.meta.env.VITE_SAFEHER_STANDALONE === "true" ? "" : "/mentor"}${path.startsWith("/mentor") ? path.slice("/mentor".length) : path}`
            : mentorPath(path);
        window.history.pushState({}, "", destination);
        setCurrentPath(window.location.pathname);
        setMobileNav(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const showToast = (message) => setToast(message);
    useEffect(() => {
        const syncPath = () => setCurrentPath(window.location.pathname);
        window.addEventListener("popstate", syncPath);
        return () => window.removeEventListener("popstate", syncPath);
    }, []);
    useEffect(() => {
        clearLegacyDemoAuthStorage();
        let active = true;
        restoreAuthSession("mentor", "mentor")
            .then((restored) => {
            if (active) {
                setAuthUser(restored);
                if (restored) {
                    setProfile((current) => ({
                        ...current,
                        name: restored.fullName || current.name,
                        university: restored.universityName || current.university,
                    }));
                }
            }
        })
            .catch(() => {
            if (active)
                setAuthUser(null);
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
        if (!role)
            return;
        let active = true;
        Promise.all([
            fetchCurrentMentorProfile(),
            fetchCurrentUserProfile("mentor"),
        ])
            .then(async ([mentorProfile, userProfile]) => {
            if (!active)
                return;
            const fileId = userProfile.profileFileId || "";
            const imageUrl = fileId ? await fetchPrivateFileUrl("mentor", fileId) : "";
            if (!active)
                return;
            setProfileFileId(fileId);
            setProfileImageUrl(imageUrl);
            setProfileLoadError("");
            setProfile((current) => ({
                ...current,
                bio: mentorProfile?.bio ?? "",
                qualifications: mentorProfile?.qualifications ?? "",
                expertise: mentorProfile?.expertise ?? "",
                experience: mentorProfile?.experienceYears !== null && mentorProfile?.experienceYears !== undefined
                    ? String(mentorProfile.experienceYears)
                    : "",
            }));
        })
            .catch((error) => {
            if (active) {
                setProfileLoadError(error instanceof SafeherApiError ? error.message : t("registrationUnavailableError"));
            }
        });
        return () => {
            active = false;
        };
    }, [role, t]);
    useEffect(() => {
        if (!role || !profileFileId)
            return;
        const refreshUrl = async () => {
            try {
                setProfileImageUrl(await fetchPrivateFileUrl("mentor", profileFileId));
                setProfileLoadError("");
            }
            catch (error) {
                setProfileLoadError(error instanceof SafeherApiError ? error.message : t("registrationUnavailableError"));
            }
        };
        const interval = window.setInterval(refreshUrl, 4 * 60 * 1000);
        return () => window.clearInterval(interval);
    }, [profileFileId, role, t]);
    useEffect(() => {
        if (assignedUniversity?.name) {
            setProfile((current) => ({ ...current, university: assignedUniversity.name }));
        }
    }, [assignedUniversity?.name]);
    useEffect(() => {
        if (!authUser)
            return;
        let active = true;
        const verify = async () => {
            try {
                const current = await restoreAuthSession("mentor", "mentor");
                if (active && !current) {
                    setAuthUser(null);
                }
            }
            catch {
                // Transient error; leave session intact.
            }
        };
        const interval = window.setInterval(verify, 60_000);
        const onVisibility = () => {
            if (document.visibilityState === "visible")
                verify();
        };
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            active = false;
            window.clearInterval(interval);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [authUser]);
    useEffect(() => {
        if (authLoading)
            return;
        if (!role && route !== "sign-in") {
            const requestedPath = window.location.pathname;
            const safeNextPath = isMentorPath(requestedPath) ? requestedPath : mentorPath("dashboard");
            window.history.replaceState({}, "", `${mentorPath("sign-in")}?next=${encodeURIComponent(safeNextPath)}`);
            setCurrentPath(window.location.pathname);
        }
        else if (role === "mentor" && route === "sign-in") {
            const requestedPath = new URLSearchParams(window.location.search).get("next");
            navigate(requestedPath && isMentorPath(requestedPath) ? requestedPath : mentorPath("dashboard"));
        }
        else if (role === "mentor" && !route && isMentorPath(currentPath)) {
            navigate(mentorPath("dashboard"));
        }
    }, [authLoading, currentPath, role, route]);
    useEffect(() => {
        if (!toast)
            return;
        const timeout = window.setTimeout(() => setToast(""), 3200);
        return () => window.clearTimeout(timeout);
    }, [toast]);
    const signIn = async (event) => {
        event.preventDefault();
        setAuthError("");
        const formData = new FormData(event.currentTarget);
        const nextEmail = String(formData.get("email") || "").trim();
        const password = String(formData.get("password") || "");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
            setAuthError(mt("form.invalidEmail"));
            return;
        }
        if (!password) {
            setAuthError(mt("form.invalidCredentials"));
            return;
        }
        setAuthBusy(true);
        try {
            const user = await signInWithPassword("mentor", nextEmail, password, "mentor");
            setAuthUser(user);
            setProfile((current) => ({
                ...current,
                name: user.fullName || current.name,
                university: user.universityName || current.university,
            }));
            const requestedPath = new URLSearchParams(window.location.search).get("next");
            navigate(requestedPath && isMentorPath(requestedPath) ? requestedPath : mentorPath("dashboard"));
        }
        catch (error) {
            if (error instanceof SafeherApiError && error.status === 403) {
                setAuthError(mt("access.body"));
            }
            else if (error instanceof SafeherApiError && error.status === 429) {
                setAuthError(t("rateLimitedError"));
            }
            else if (error instanceof SafeherApiError && error.status === 0) {
                setAuthError(t("serverUnavailableError"));
            }
            else {
                setAuthError(mt("form.invalidCredentials"));
            }
        }
        finally {
            setAuthBusy(false);
        }
    };
    const signOut = async () => {
        const requestedPath = window.location.pathname;
        const returnPath = isMentorPath(requestedPath) && !requestedPath.endsWith("/sign-in")
            ? requestedPath
            : mentorPath("dashboard");
        try {
            await signOutSession("mentor");
        }
        catch {
            // Token cleared locally.
        }
        setAuthUser(null);
        setProfileImageUrl("");
        setProfileFileId("");
        navigate(`${mentorPath("sign-in")}?next=${encodeURIComponent(returnPath)}`);
    };
    const courseTitle = (course) => course.titleKey ? mt(course.titleKey) : course.title;
    const courseDescription = (course) => course.descriptionKey ? mt(course.descriptionKey) : course.description;
    const localizedText = (value) => i18n.exists(value, { ns: "mentor" }) ? mt(value) : value;
    const getCourseName = (courseId) => {
        const course = courses.find((item) => item.id === courseId);
        return course ? courseTitle(course) : mt("common.course");
    };
    const assignedUniversityId = assignedUniversity?.id;
    const authorizedStudents = useMemo(() => initialStudents.filter((student) => student.universityId === assignedUniversityId), [assignedUniversityId]);
    const authorizedCourses = useMemo(() => courses.filter((course) => course.universityId === assignedUniversityId && !course.archived), [courses, assignedUniversityId]);
    const authorizedCourseIds = useMemo(() => new Set(authorizedCourses.map((course) => course.id)), [authorizedCourses]);
    const authorizedLessons = useMemo(() => lessons.filter((item) => authorizedCourseIds.has(item.courseId)), [lessons, authorizedCourseIds]);
    const authorizedMaterials = useMemo(() => materials.filter((item) => authorizedCourseIds.has(item.courseId)), [materials, authorizedCourseIds]);
    const authorizedAssessments = useMemo(() => assessments.filter((item) => authorizedCourseIds.has(item.courseId)), [assessments, authorizedCourseIds]);
    const authorizedStudentIds = useMemo(() => new Set(authorizedStudents.map((student) => student.id)), [authorizedStudents]);
    const authorizedSessions = useMemo(() => sessions.filter((item) => authorizedStudentIds.has(item.studentId)), [sessions, authorizedStudentIds]);
    const authorizedConversations = useMemo(() => conversations.filter((item) => authorizedStudentIds.has(item.studentId)), [conversations, authorizedStudentIds]);
    const getStudent = (studentId) => authorizedStudents.find((item) => item.id === studentId) ?? authorizedStudents[0];
    const unreadCount = notifications.filter((item) => !item.read).length;
    const openModal = (type, id) => setModal({ type, id });
    const closeModal = () => setModal(null);
    const updateContentStatus = (type, id, status) => {
        const update = (setItems) => {
            setItems((items) => items.map((item) => item.id === id ? { ...item, status, feedback: "" } : item));
        };
        if (type === "course")
            update(setCourses);
        if (type === "lesson")
            update(setLessons);
        if (type === "material")
            update(setMaterials);
        if (type === "assessment")
            update(setAssessments);
        showToast(status === "pending" ? mt("toast.submitted") : mt("toast.saved"));
    };
    const handleModalSubmit = (event) => {
        event.preventDefault();
        if (!modal)
            return;
        const form = event.currentTarget;
        const data = new FormData(form);
        const value = (key) => String(data.get(key) || "").trim();
        const lines = (key) => value(key).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        const submitter = event.nativeEvent instanceof SubmitEvent ? event.nativeEvent.submitter : null;
        const action = submitter instanceof HTMLButtonElement && submitter.name === "action" ? submitter.value : "draft";
        const status = action === "submit" ? "pending" : "draft";
        const editingId = modal.id;
        if (modal.type === "course") {
            const existing = editingId ? courses.find((item) => item.id === editingId) : undefined;
            const course = {
                id: existing?.id || newId("course"),
                universityId: existing?.universityId || assignedUniversityId,
                title: value("title"),
                description: value("description"),
                category: value("category"),
                department: value("department"),
                level: value("level"),
                duration: value("duration"),
                durationKey: existing?.durationKey && value("duration") === mt(existing.durationKey) ? existing.durationKey : undefined,
                objectives: lines("objectives"),
                prerequisites: value("prerequisites"),
                coverUrl: value("coverUrl"),
                modules: lines("modules"),
                status,
                feedback: "",
                published: false,
                archived: false,
                updatedAt: new Date().toISOString(),
            };
            setCourses((items) => existing ? items.map((item) => item.id === existing.id ? course : item) : [course, ...items]);
        }
        else if (modal.type === "lesson") {
            if (!authorizedCourseIds.has(value("courseId"))) {
                showToast(mt("common.scope"));
                return;
            }
            const videoFile = data.get("videoFile");
            if (!value("videoUrl") && !(videoFile instanceof File && videoFile.size)) {
                showToast(mt("form.videoRequired"));
                return;
            }
            if (videoFile instanceof File && videoFile.size && !videoFile.type.startsWith("video/") && !/\.(mp4|webm|mov|m4v|ogv)$/i.test(videoFile.name)) {
                showToast(mt("form.videoType"));
                return;
            }
            const lesson = {
                id: editingId || newId("lesson"),
                title: value("title"),
                description: value("description"),
                courseId: value("courseId"),
                chapter: value("chapter"),
                videoUrl: value("videoUrl"),
                videoFileName: videoFile instanceof File && videoFile.size ? videoFile.name : "",
                thumbnailUrl: value("thumbnailUrl"),
                duration: Number(value("duration")) || 0,
                status,
                feedback: "",
                updatedAt: new Date().toISOString(),
            };
            setLessons((items) => editingId ? items.map((item) => item.id === editingId ? lesson : item) : [lesson, ...items]);
        }
        else if (modal.type === "material") {
            if (!authorizedCourseIds.has(value("courseId"))) {
                showToast(mt("common.scope"));
                return;
            }
            const file = data.get("file");
            if (!(file instanceof File && file.size) && !editingId) {
                showToast(mt("form.pdfRequired"));
                return;
            }
            if (file instanceof File && file.size && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
                showToast(mt("materials.pdfOnly"));
                return;
            }
            const material = {
                id: editingId || newId("material"),
                title: value("title"),
                description: value("description"),
                courseId: value("courseId"),
                fileName: file instanceof File && file.size ? file.name : value("fileName"),
                fileSize: file instanceof File && file.size ? file.size : Number(value("fileSize")) || 0,
                fileType: "application/pdf",
                status,
                feedback: "",
                updatedAt: new Date().toISOString(),
            };
            setMaterials((items) => editingId ? items.map((item) => item.id === editingId ? material : item) : [material, ...items]);
        }
        else if (modal.type === "quiz" || modal.type === "assignment") {
            if (!authorizedCourseIds.has(value("courseId"))) {
                showToast(mt("common.scope"));
                return;
            }
            const assessment = {
                id: editingId || newId("assessment"),
                kind: modal.type,
                title: value("title"),
                courseId: value("courseId"),
                questionType: value("questionType"),
                question: value("question"),
                options: lines("options"),
                instructions: value("instructions"),
                deadline: value("deadline"),
                marks: Number(value("marks")) || 0,
                status,
                feedback: "",
                submissions: editingId ? (assessments.find((item) => item.id === editingId)?.submissions || []) : [],
            };
            setAssessments((items) => editingId ? items.map((item) => item.id === editingId ? assessment : item) : [assessment, ...items]);
        }
        else if (modal.type === "session") {
            if (!authorizedStudentIds.has(value("studentId"))) {
                showToast(mt("common.scope"));
                return;
            }
            const existing = editingId ? sessions.find((item) => item.id === editingId) : undefined;
            const session = {
                id: existing?.id || newId("session"),
                studentId: value("studentId"),
                topic: value("topic"),
                date: value("date"),
                time: value("time"),
                duration: Number(value("duration")) || 45,
                type: value("type") === "group" ? "group" : "individual",
                description: value("description"),
                notes: value("notes"),
                status: existing?.status === "completed" ? "completed" : "upcoming",
            };
            setSessions((items) => existing ? items.map((item) => item.id === existing.id ? session : item) : [session, ...items]);
        }
        closeModal();
        showToast(action === "submit" ? mt("toast.submitted") : mt("toast.saved"));
    };
    const filteredStudents = useMemo(() => authorizedStudents.filter((student) => {
        const matchesSearch = `${student.name} ${student.email} ${student.university}`.toLowerCase().includes(search.toLowerCase());
        return matchesSearch && (studentFilter === "all" || (studentFilter === "needsSupport" ? student.needsSupport : !student.needsSupport));
    }), [authorizedStudents, search, studentFilter]);
    const visibleCourses = useMemo(() => authorizedCourses.filter((course) => `${courseTitle(course)} ${course.department}`.toLowerCase().includes(search.toLowerCase())), [authorizedCourses, search, i18n.resolvedLanguage]);
    if (authLoading) {
        return <div className="mentor-auth-loading" aria-live="polite">{mt("common.loading")}</div>;
    }
    if (role && role !== "mentor") {
        return <AccessDenied onSignOut={signOut} t={mt}/>;
    }
    if (!role && route !== "sign-in") {
        return <div className="mentor-auth-loading" aria-live="polite">{mt("common.loading")}</div>;
    }
    if (!role && route === "sign-in") {
        return <MentorSignIn onSubmit={signIn} onHome={() => navigate(mentorPath("dashboard"))} message={authError || toast} busy={authBusy} t={mt} signInLabel={t("signIn")}/>;
    }
    const universityLabel = assignedUniversity?.name || "—";
    const pageTitle = mt(`nav.${activeSection}`);
    const page = renderPage();
    function renderPage() {
        switch (activeSection) {
            case "dashboard":
                return renderOverview();
            case "students":
                return renderStudents();
            case "courses":
                return renderCourses();
            case "lessons":
                return renderLessons();
            case "materials":
                return renderMaterials();
            case "assessments":
                return renderAssessments();
            case "sessions":
                return renderSessions();
            case "progress":
                return renderProgress();
            case "messages":
                return renderMessages();
            case "reviews":
                return renderReviews();
            case "profile":
                return renderProfile();
            case "notifications":
                return renderNotifications();
            case "settings":
                return renderSettings();
            default:
                return renderOverview();
        }
    }
    function renderOverview() {
        const pendingCount = [...authorizedCourses, ...authorizedLessons, ...authorizedMaterials, ...authorizedAssessments].filter((item) => item.status === "pending").length;
        const stats = [
            { label: mt("overview.assignedStudents"), value: formatNumber(authorizedStudents.length), icon: Users, tone: "gold" },
            { label: mt("overview.activeCourses"), value: formatNumber(authorizedCourses.length), icon: BookOpen, tone: "lilac" },
            { label: mt("overview.pendingReviews"), value: formatNumber(pendingCount), icon: ShieldCheck, tone: "rose" },
            { label: mt("overview.upcomingSessions"), value: formatNumber(authorizedSessions.filter((item) => item.status === "upcoming").length), icon: CalendarDays, tone: "blue" },
        ];
        const bars = [42, 56, 49, 72, 65, 84];
        return <div className="mentor-page-stack">
      <section className="mentor-welcome">
        <div><span className="mentor-eyebrow">{mt("overview.eyebrow")}</span><h2>{mt("overview.greeting", { name: mentorName === "Mentor" ? mt("profile.roleMentor") : mentorName })}</h2><p>{mt("overview.subtitle")}</p></div>
        <div className="mentor-assigned-university"><Building2 size={18}/><span>{mt("profile.assignedUniversity")}</span><strong>{universityLabel}</strong></div>
        <button className="button button-gold" onClick={() => openModal("session")}><Plus size={16}/> {mt("sessions.new")}</button>
      </section>
      <div className="mentor-stat-grid">{stats.map(({ label, value, icon: Icon, tone }) => <article className="mentor-stat-card" key={label}><span className={`mentor-stat-icon ${tone}`}><Icon size={18}/></span><span className="mentor-stat-label">{label}</span><strong>{value}</strong><small>{mt("common.showingDemo")}</small></article>)}</div>
      <div className="mentor-overview-grid">
        <section className="mentor-panel">
          <PanelHeading eyebrow={mt("overview.engagement")} title={mt("overview.progressTitle")} action={mt("nav.progress")} onAction={() => navigate("progress")}/>
          <div className="mentor-chart" role="img" aria-label={mt("overview.progressTitle")}>{bars.map((value, index) => <div className="mentor-chart-bar" key={index}><span style={{ height: `${value}%` }}/><small>{formatDate(new Date(2026, index + 6, 1), { month: "short" })}</small></div>)}</div>
          <div className="mentor-chart-legend"><span><i /> {mt("overview.progress")}</span><span>{formatNumber(78)}% {mt("overview.engagement")}</span></div>
        </section>
        <section className="mentor-panel">
          <PanelHeading eyebrow={mt("overview.recentActivity")} title={mt("overview.recentActivity")} action={mt("common.all")} onAction={() => navigate("notifications")}/>
          <div className="mentor-activity"><span className="activity-dot"/><div><strong>{mt("overview.activityAddedCourse")}</strong><small>{formatDate("2026-12-19", { month: "short", day: "numeric" })}</small></div></div>
          <div className="mentor-activity"><span className="activity-dot rose"/><div><strong>{mt("overview.activitySubmitted")}</strong><small>{formatDate("2026-12-18", { month: "short", day: "numeric" })}</small></div></div>
          <div className="mentor-activity"><span className="activity-dot blue"/><div><strong>{mt("overview.activitySession")}</strong><small>{formatDate("2026-12-17", { month: "short", day: "numeric" })}</small></div></div>
        </section>
      </div>
      <section className="mentor-panel">
        <PanelHeading eyebrow={mt("students.eyebrow")} title={mt("students.title")} action={mt("common.all")} onAction={() => navigate("students")}/>
        <div className="mentor-mini-students">{authorizedStudents.slice(0, 4).map((student) => <button key={student.id} className="mentor-mini-student" onClick={() => { setSelectedStudent(student.id); navigate("students"); }}><Avatar name={student.name}/><span><strong>{student.name}</strong><small>{mt(student.departmentKey)}</small></span><ProgressValue value={student.progress}/></button>)}</div>
      </section>
      <p className="mentor-demo-note"><ShieldCheck size={15}/> {mt("common.scope")} {mt("common.showingDemo")}</p>
    </div>;
    }
    function renderStudents() {
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("students.eyebrow")} title={mt("students.title")} description={mt("common.scope")} action={<select className="mentor-select filter-select" value={studentFilter} onChange={(event) => setStudentFilter(event.target.value)}><option value="all">{mt("common.all")}</option><option value="needsSupport">{mt("students.needsSupport")}</option><option value="onTrack">{mt("overview.progress")}</option></select>}/>
      <section className="mentor-panel">
        <label className="mentor-search"><Search size={16}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={mt("students.search")}/></label>
        <div className="mentor-table-wrap"><table className="mentor-table"><thead><tr><th>{mt("common.student")}</th><th>{mt("common.university")}</th><th>{mt("common.department")}</th><th>{mt("students.activity")}</th><th>{mt("overview.progress")}</th><th>{mt("assessments.assignment")}</th><th>{mt("common.actions")}</th></tr></thead><tbody>
          {filteredStudents.map((student) => <tr key={student.id}><td><span className="mentor-person"><Avatar name={student.name}/><span><strong>{student.name}</strong><small>{mt("students.year", { year: formatNumber(student.year) })}</small></span></span></td><td>{student.university}</td><td>{mt(student.departmentKey)}</td><td>{formatDate(student.lastActive, { month: "short", day: "numeric" })}</td><td><ProgressValue value={student.progress}/></td><td><StatusBadge status={student.assignmentStatus === "submitted" ? "approved" : student.assignmentStatus === "inProgress" ? "pending" : "draft"} t={mt}/></td><td><button className="mentor-icon-action" aria-label={mt("students.viewProfile")} onClick={() => setSelectedStudent(student.id)}><MoreHorizontal size={17}/></button></td></tr>)}
        </tbody></table></div>
        {!filteredStudents.length && <EmptyState text={mt("common.noResults")}/>}
        <p className="mentor-scope-note"><ShieldCheck size={14}/> {mt("common.scope")}</p>
      </section>
      {selectedStudent && <StudentDetail student={getStudent(selectedStudent)} t={mt} onClose={() => setSelectedStudent("")} onMessage={() => { setActiveConversation(selectedStudent); navigate("messages"); setSelectedStudent(""); }}/>}
    </div>;
    }
    function renderCourses() {
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.courses")} title={mt("courses.title")} description={mt("courses.subtitle")} action={<button className="button button-primary" onClick={() => openModal("course")}><Plus size={15}/> {mt("courses.new")}</button>}/>
      <div className="mentor-content-grid">{visibleCourses.map((course) => <article className="mentor-content-card" key={course.id}><div className="mentor-content-card-top"><span className="mentor-content-icon"><GraduationCap size={19}/></span><StatusBadge status={course.status} t={mt}/></div><h3>{courseTitle(course)}</h3><p>{courseDescription(course)}</p><div className="mentor-content-meta"><span>{mt(`categories.${course.category}`)}</span><span>{mt(`levels.${course.level}`)}</span><span>{course.durationKey ? mt(course.durationKey) : course.duration}</span></div><div className="mentor-module-list">{course.modules.slice(0, 3).map((module) => <span key={module}>{localizedText(module)}</span>)}{course.modules.length > 3 && <span>+{formatNumber(course.modules.length - 3)}</span>}</div>{course.feedback && <p className="mentor-feedback"><strong>{mt("reviews.adminFeedback")}:</strong> {localizedText(course.feedback)}</p>}<div className="mentor-card-actions"><button className="button button-outline" onClick={() => openModal("course", course.id)}>{mt("common.edit")}</button><button className="mentor-icon-action" aria-label={mt("common.preview")} onClick={() => showToast(`${mt("courses.previewTitle")}: ${courseTitle(course)}`)}><ArrowRight size={16}/></button>{course.status === "draft" || course.status === "revision" ? <button className="button button-primary" onClick={() => updateContentStatus("course", course.id, "pending")}>{mt("common.submitReview")}</button> : null}{course.status === "approved" && !course.published && <button className="button button-primary" onClick={() => setCourses((items) => items.map((item) => item.id === course.id ? { ...item, published: true } : item))}>{mt("common.publish")}</button>}<button className="mentor-text-action" onClick={() => setCourses((items) => items.map((item) => item.id === course.id ? { ...item, archived: true } : item))}>{mt("common.archive")}</button></div></article>)}</div>
      {!visibleCourses.length && <EmptyState text={mt("common.noResults")}/>}
      <p className="mentor-demo-note"><ShieldCheck size={15}/> {mt("courses.publishedNote")} {mt("common.noStorage")}</p>
    </div>;
    }
    function renderLessons() {
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.lessons")} title={mt("lessons.title")} description={mt("lessons.subtitle")} action={<button className="button button-primary" onClick={() => openModal("lesson")}><Plus size={15}/> {mt("lessons.new")}</button>}/>
      <section className="mentor-panel"><div className="mentor-table-wrap"><table className="mentor-table"><thead><tr><th>{mt("common.title")}</th><th>{mt("common.course")}</th><th>{mt("lessons.chapter")}</th><th>{mt("common.duration")}</th><th>{mt("common.status")}</th><th>{mt("common.actions")}</th></tr></thead><tbody>{authorizedLessons.map((lesson) => <tr key={lesson.id}><td><span className="mentor-person"><span className="mentor-content-icon"><Video size={17}/></span><span><strong>{lesson.titleKey ? mt(lesson.titleKey) : lesson.title}</strong><small>{lesson.description || mt("common.showingDemo")}</small></span></span></td><td>{getCourseName(lesson.courseId)}</td><td>{lesson.chapter}</td><td>{formatNumber(lesson.duration)} {mt("common.minuteUnit")}</td><td><StatusBadge status={lesson.status} t={mt}/></td><td><div className="mentor-actions-inline"><button className="mentor-icon-action" aria-label={mt("common.edit")} onClick={() => openModal("lesson", lesson.id)}><MoreHorizontal size={17}/></button>{lesson.status === "draft" || lesson.status === "revision" ? <button className="mentor-text-action" onClick={() => updateContentStatus("lesson", lesson.id, "pending")}>{mt("common.submitReview")}</button> : null}</div></td></tr>)}</tbody></table></div>{!authorizedLessons.length && <EmptyState text={mt("common.empty")}/>}</section>
    </div>;
    }
    function renderMaterials() {
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.materials")} title={mt("materials.title")} description={mt("materials.subtitle")} action={<button className="button button-primary" onClick={() => openModal("material")}><Plus size={15}/> {mt("materials.new")}</button>}/>
      <p className="mentor-demo-note"><FileText size={15}/> {mt("materials.fileNotSaved")}</p>
      <section className="mentor-panel"><div className="mentor-table-wrap"><table className="mentor-table"><thead><tr><th>{mt("common.title")}</th><th>{mt("common.fileName")}</th><th>{mt("common.fileSize")}</th><th>{mt("common.course")}</th><th>{mt("common.uploadDate")}</th><th>{mt("common.status")}</th><th>{mt("common.actions")}</th></tr></thead><tbody>{authorizedMaterials.map((material) => <tr key={material.id}><td><strong>{material.titleKey ? mt(material.titleKey) : material.title}</strong><small className="mentor-table-sub">{material.description ? localizedText(material.description) : mt("common.showingDemo")}</small></td><td>{material.fileName}</td><td>{formatFileSize(material.fileSize)}</td><td>{getCourseName(material.courseId)}</td><td>{formatDate(material.updatedAt, { month: "short", day: "numeric", year: "numeric" })}</td><td><StatusBadge status={material.status} t={mt}/></td><td><div className="mentor-actions-inline"><button className="mentor-icon-action" aria-label={mt("common.edit")} onClick={() => openModal("material", material.id)}><MoreHorizontal size={17}/></button>{material.status === "draft" || material.status === "revision" ? <button className="mentor-text-action" onClick={() => updateContentStatus("material", material.id, "pending")}>{mt("common.submitReview")}</button> : null}</div></td></tr>)}</tbody></table></div>{!authorizedMaterials.length && <EmptyState text={mt("common.empty")}/>}</section>
    </div>;
    }
    function renderAssessments() {
        const visibleAssessments = authorizedAssessments.filter((assessment) => assessment.kind === assessmentKind);
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.assessments")} title={mt("assessments.title")} description={mt("assessments.demoGrade")} action={<div className="mentor-action-group"><button className="button button-outline" onClick={() => openModal("assignment")}><Plus size={14}/> {mt("assessments.newAssignment")}</button><button className="button button-primary" onClick={() => openModal("quiz")}><Plus size={14}/> {mt("assessments.newQuiz")}</button></div>}/>
      <div className="mentor-tabs"><button className={assessmentKind === "quiz" ? "active" : ""} onClick={() => setAssessmentKind("quiz")}>{mt("assessments.quiz")}</button><button className={assessmentKind === "assignment" ? "active" : ""} onClick={() => setAssessmentKind("assignment")}>{mt("assessments.assignment")}</button></div>
      <div className="mentor-assessment-list">{visibleAssessments.map((assessment) => <article className="mentor-panel mentor-assessment" key={assessment.id}><div className="mentor-assessment-heading"><span className="mentor-content-icon"><ClipboardCheck size={18}/></span><div><h3>{localizedText(assessment.title)}</h3><small>{getCourseName(assessment.courseId)} · {mt("common.deadline")} {formatDate(assessment.deadline, { month: "short", day: "numeric", year: "numeric" })}</small></div><StatusBadge status={assessment.status} t={mt}/></div><p>{localizedText(assessment.question)}</p><div className="mentor-content-meta"><span>{mt(`questionTypes.${assessment.questionType}`)}</span><span>{formatNumber(assessment.marks)} {mt("assessments.marks")}</span><span>{formatNumber(assessment.submissions.length)} {mt("assessments.submissions")}</span></div><div className="mentor-card-actions"><button className="button button-outline" onClick={() => setExpandedAssessment(expandedAssessment === assessment.id ? "" : assessment.id)}>{expandedAssessment === assessment.id ? mt("common.close") : mt("assessments.submissions")}</button><button className="mentor-icon-action" aria-label={mt("common.edit")} onClick={() => openModal(assessment.kind, assessment.id)}><MoreHorizontal size={17}/></button>{assessment.status === "draft" || assessment.status === "revision" ? <button className="button button-primary" onClick={() => updateContentStatus("assessment", assessment.id, "pending")}>{mt("common.submitReview")}</button> : null}</div>{expandedAssessment === assessment.id && <SubmissionList assessment={assessment} students={authorizedStudents} onGrade={(submissionId, score, feedback) => setAssessments((items) => items.map((item) => item.id === assessment.id ? { ...item, submissions: item.submissions.map((submission) => submission.id === submissionId ? { ...submission, score, feedback } : submission) } : item))} t={mt}/>}</article>)}</div>
    </div>;
    }
    function renderSessions() {
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.sessions")} title={mt("sessions.title")} description={mt("common.showingDemo")} action={<button className="button button-primary" onClick={() => openModal("session")}><Plus size={15}/> {mt("sessions.new")}</button>}/>
      <div className="mentor-session-list">{authorizedSessions.map((session) => <article className="mentor-panel mentor-session" key={session.id}><span className="mentor-session-date"><strong>{formatDate(session.date, { day: "numeric" })}</strong><small>{formatDate(session.date, { month: "short" }).toUpperCase()}</small></span><div className="mentor-session-details"><div className="mentor-session-title"><h3>{localizedText(session.topic)}</h3><StatusBadge status={session.status === "upcoming" ? "pending" : session.status === "completed" ? "approved" : "rejected"} t={mt}/></div><p>{getStudent(session.studentId)?.name} · {mt(session.type === "group" ? "sessions.group" : "sessions.individual")}</p><small><Clock3 size={13}/> {formatTime(`${session.date}T${session.time}`)} · {formatNumber(session.duration)} {mt("common.minuteUnit")}</small>{session.description && <p>{session.description}</p>}{session.notes && <p className="mentor-feedback">{mt("sessions.notes")}: {localizedText(session.notes)}</p>}</div><div className="mentor-session-actions"><button className="button button-outline" onClick={() => openModal("session", session.id)}>{mt("sessions.reschedule")}</button>{session.status === "upcoming" && <button className="mentor-text-action" onClick={() => setSessions((items) => items.map((item) => item.id === session.id ? { ...item, status: "completed" } : item))}>{mt("sessions.completed")}</button>}{session.status === "upcoming" && <button className="mentor-text-action danger" onClick={() => setSessions((items) => items.map((item) => item.id === session.id ? { ...item, status: "cancelled" } : item))}>{mt("sessions.cancel")}</button>}</div></article>)}</div>
      {!authorizedSessions.length && <EmptyState text={mt("common.empty")}/>}
    </div>;
    }
    function renderProgress() {
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.progress")} title={mt("progress.title")} description={mt("common.scope")}/>
      <div className="mentor-stat-grid three">{[
                { label: mt("progress.courseCompletion"), value: `${formatNumber(72)}%` },
                { label: mt("progress.quizPerformance"), value: `${formatNumber(78)}%` },
                { label: mt("progress.participation"), value: `${formatNumber(86)}%` },
            ].map((item) => <article className="mentor-stat-card" key={item.label}><span className="mentor-stat-label">{item.label}</span><strong>{item.value}</strong><small>{mt("common.showingDemo")}</small></article>)}</div>
      <section className="mentor-panel"><PanelHeading eyebrow={mt("progress.courseCompletion")} title={mt("progress.title")}/><div className="mentor-progress-table">{authorizedStudents.map((student) => <div className="mentor-progress-row" key={student.id}><Avatar name={student.name}/><div className="mentor-progress-info"><strong>{student.name}</strong><small>{mt(student.departmentKey)} · {getCourseName(authorizedCourses[0]?.id || "")}</small><div className="mentor-progress-track"><span style={{ width: `${student.progress}%` }}/></div></div><ProgressValue value={student.progress}/><span className={`mentor-support-flag ${student.needsSupport ? "needs-support" : ""}`}>{student.needsSupport ? mt("progress.needsAttention") : mt("common.approved")}</span><button className="mentor-text-action" onClick={() => { setSelectedStudent(student.id); }}>{mt("progress.recommendation")}</button></div>)}</div></section>
      <p className="mentor-demo-note"><ShieldCheck size={15}/> {mt("common.showingDemo")}</p>
      {selectedStudent && <StudentDetail student={getStudent(selectedStudent)} t={mt} onClose={() => setSelectedStudent("")} onMessage={() => { setActiveConversation(selectedStudent); navigate("messages"); setSelectedStudent(""); }}/>}
    </div>;
    }
    function renderMessages() {
        const conversation = authorizedConversations.find((item) => item.studentId === activeConversation) ?? { studentId: activeConversation, messages: [] };
        const currentStudent = getStudent(activeConversation);
        if (!authorizedStudents.length) {
            return <div className="mentor-page-stack"><PageIntro eyebrow={mt("nav.messages")} title={mt("messages.title")} description={mt("messages.demo")}/><section className="mentor-panel"><EmptyState text={mt("common.empty")}/></section></div>;
        }
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.messages")} title={mt("messages.title")} description={mt("messages.demo")}/>
      <section className="mentor-panel mentor-messaging"><div className="mentor-conversation-list">{authorizedStudents.map((student) => { const thread = authorizedConversations.find((item) => item.studentId === student.id); const lastMessage = thread?.messages[thread.messages.length - 1]; return <button key={student.id} className={`mentor-conversation ${student.id === activeConversation ? "active" : ""}`} onClick={() => setActiveConversation(student.id)}><Avatar name={student.name}/><span><strong>{student.name}</strong><small>{lastMessage ? localizedText(lastMessage.text) : mt("messages.selectConversation")}</small></span>{lastMessage?.sender === "student" && <i />}</button>; })}</div><div className="mentor-chat"><header><Avatar name={currentStudent?.name || mt("common.student")}/><div><strong>{currentStudent?.name || mt("common.student")}</strong><small>{currentStudent ? mt(currentStudent.departmentKey) : ""}</small></div></header><div className="mentor-chat-messages">{conversation.messages.map((message) => <div className={`mentor-chat-bubble ${message.sender}`} key={message.id}><p>{localizedText(message.text)}</p><small>{formatTime(message.sentAt)}</small></div>)}{!conversation.messages.length && <EmptyState text={mt("messages.selectConversation")}/>}</div><form className="mentor-chat-compose" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const text = String(data.get("message") || "").trim(); if (!text)
            return; const newMessage = { id: newId("message"), sender: "mentor", text, sentAt: new Date().toISOString() }; setConversations((items) => { const exists = items.find((item) => item.studentId === activeConversation); return exists ? items.map((item) => item.studentId === activeConversation ? { ...item, messages: [...item.messages, newMessage] } : item) : [...items, { studentId: activeConversation, messages: [newMessage] }]; }); event.currentTarget.reset(); showToast(mt("messages.demo")); }}><input name="message" aria-label={mt("messages.write")} placeholder={mt("messages.write")}/><button className="button button-primary" type="submit"><Send size={15}/> {mt("messages.send")}</button></form></div></section>
    </div>;
    }
    function renderReviews() {
        const items = [
            ...authorizedCourses.map((item) => ({ id: item.id, title: courseTitle(item), type: mt("nav.courses"), status: item.status, feedback: item.feedback })),
            ...authorizedLessons.map((item) => ({ id: item.id, title: item.titleKey ? mt(item.titleKey) : item.title, type: mt("nav.lessons"), status: item.status, feedback: item.feedback })),
            ...authorizedMaterials.map((item) => ({ id: item.id, title: item.titleKey ? mt(item.titleKey) : item.title, type: mt("nav.materials"), status: item.status, feedback: item.feedback })),
            ...authorizedAssessments.map((item) => ({ id: item.id, title: localizedText(item.title), type: mt(item.kind === "quiz" ? "assessments.quiz" : "assessments.assignment"), status: item.status, feedback: item.feedback })),
        ].filter((item) => reviewFilter === "all" || item.status === reviewFilter);
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.reviews")} title={mt("reviews.title")} description={mt("reviews.subtitle")}/>
      <div className="mentor-tabs">{["all", "draft", "pending", "approved", "rejected", "revision"].map((status) => <button className={reviewFilter === status ? "active" : ""} key={status} onClick={() => setReviewFilter(status)}>{status === "all" ? mt("common.all") : mt(`common.${status}`)}</button>)}</div>
      <section className="mentor-panel"><div className="mentor-table-wrap"><table className="mentor-table"><thead><tr><th>{mt("reviews.type")}</th><th>{mt("common.title")}</th><th>{mt("common.status")}</th><th>{mt("reviews.adminFeedback")}</th></tr></thead><tbody>{items.map((item) => <tr key={`${item.type}-${item.id}`}><td>{item.type}</td><td>{item.title}</td><td><StatusBadge status={item.status} t={mt}/></td><td>{item.feedback ? localizedText(item.feedback) : mt("reviews.noFeedback")}</td></tr>)}</tbody></table></div>{!items.length && <EmptyState text={mt("common.empty")}/>}</section>
      <p className="mentor-demo-note"><ShieldCheck size={15}/> {mt("reviews.subtitle")}</p>
    </div>;
    }
    function renderProfile() {
        const saveProfile = async (event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const nextName = String(data.get("name") || profile.name).trim();
            const nextBio = String(data.get("bio") || "").trim();
            const nextQualifications = String(data.get("qualifications") || "").trim();
            const nextExpertise = String(data.get("expertise") || "").trim();
            const nextExperience = String(data.get("experience") || "").trim();
            const parsedExperience = nextExperience === "" ? null : Number(nextExperience);
            const image = data.get("profileImage");
            try {
                const updatedUser = await updateCurrentUserProfile("mentor", { fullName: nextName });
                await updateCurrentMentorProfile({
                    bio: nextBio || null,
                    qualifications: nextQualifications || null,
                    expertise: nextExpertise || null,
                    experienceYears: Number.isInteger(parsedExperience) && parsedExperience >= 0 ? parsedExperience : null,
                });
                setAuthUser(updatedUser);
                setProfile({
                    name: updatedUser.fullName,
                    university: universityLabel,
                    department: String(data.get("department") || ""),
                    bio: nextBio,
                    qualifications: nextQualifications,
                    expertise: nextExpertise,
                    subjects: String(data.get("subjects") || ""),
                    experience: nextExperience,
                    links: String(data.get("links") || ""),
                });
                if (image instanceof Blob && image.size) {
                    const uploaded = await uploadProfileImage("mentor", image);
                    setProfileFileId(uploaded.id);
                    setProfileImageUrl(await fetchPrivateFileUrl("mentor", uploaded.id));
                }
                setProfileLoadError("");
                showToast(mt("toast.saved"));
            }
            catch (error) {
            const message = error instanceof SafeherApiError ? error.message : t("registrationUnavailableError");
            setProfileLoadError(message);
            showToast(message);
            }
        };
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.profile")} title={mt("profile.title")} description={mt("profile.verification")}/>
      <section className="mentor-panel"><div className="mentor-profile-banner"><Avatar name={profile.name || mentorName} imageUrl={profileImageUrl}/><div><h2>{profile.name || mentorName}</h2><p>{universityLabel}</p><StatusBadge status="approved" t={mt}/> <span className="mentor-role-chip">{mt("profile.verified")}</span></div>      <span className="mentor-role-chip">{mt("profile.roleMentor")}</span></div>
        {profileLoadError && <p className="form-error" role="status">{profileLoadError}</p>}
        <form className="mentor-form-grid" onSubmit={saveProfile}>
          <Field label={mt("common.name")}><input name="name" required defaultValue={profile.name}/></Field>
          <Field label={mt("common.email")}><input type="email" name="email" value={email} readOnly/></Field>
          <Field label={mt("common.university")}><input name="university" value={universityLabel} readOnly/></Field>
          <Field label={mt("common.department")}><input name="department" required defaultValue={localizedText(profile.department)}/></Field>
          <Field label={mt("profile.qualifications")}><input name="qualifications" defaultValue={localizedText(profile.qualifications)}/></Field>
          <Field label={mt("profile.experience")}><input name="experience" type="number" min="0" defaultValue={profile.experience}/></Field>
          <Field label={mt("profile.bio")} wide><textarea name="bio" rows={3} defaultValue={localizedText(profile.bio)}/></Field>
          <Field label={mt("profile.expertise")}><input name="expertise" defaultValue={localizedText(profile.expertise)}/></Field>
          <Field label={mt("profile.subjects")}><input name="subjects" defaultValue={localizedText(profile.subjects)}/></Field>
          <Field label={mt("profile.professionalLinks")} wide><input type="url" name="links" defaultValue={profile.links}/></Field>
          <Field label={mt("profile.photo")} wide><input type="file" name="profileImage" accept="image/jpeg,image/png,image/webp"/></Field>
          <div className="mentor-form-actions"><button className="button button-primary" type="submit">{mt("common.save")}</button></div>
        </form>
      </section>
    </div>;
    }
    function renderNotifications() {
        const markRead = (id) => setNotifications((items) => items.map((item) => item.id === id ? { ...item, read: true } : item));
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.notifications")} title={mt("notifications.title")} action={<button className="button button-outline" onClick={() => setNotifications((items) => items.map((item) => ({ ...item, read: true })))}>{mt("notifications.markAllRead")}</button>}/>
      <div className="mentor-notification-list">{notifications.map((notice) => <article className={`mentor-panel mentor-notification ${notice.read ? "read" : ""}`} key={notice.id}><span className="mentor-notification-icon"><BellIcon /></span><div><strong>{mt(notice.messageKey)}</strong><small>{formatDate(notice.date, { month: "short", day: "numeric", year: "numeric" })} · {formatTime(notice.date)}</small></div>{!notice.read && <button className="mentor-text-action" onClick={() => markRead(notice.id)}>{mt("notifications.markRead")}</button>}</article>)}</div>
      {!notifications.length && <EmptyState text={mt("common.empty")}/>}
    </div>;
    }
    function renderSettings() {
        const currentLanguage = (i18n.resolvedLanguage || i18n.language).split("-")[0];
        return <div className="mentor-page-stack">
      <PageIntro eyebrow={mt("nav.settings")} title={mt("settings.title")} description={mt("common.demo")}/>
      <section className="mentor-panel"><h3>{mt("settings.notifications")}</h3><Preference label={mt("settings.emailNotifications")} checked={emailNotifications} onChange={setEmailNotifications}/><Preference label={mt("settings.sessionReminders")} checked={sessionReminders} onChange={setSessionReminders}/></section>
      <section className="mentor-panel"><h3>{mt("settings.display")}</h3><Preference label={mt("settings.compact")} checked={compactDisplay} onChange={setCompactDisplay}/></section>
      <section className="mentor-panel"><h3>{mt("settings.language")}</h3><p>{mt("settings.languageShared")}</p><select className="mentor-select" value={currentLanguage} onChange={(event) => void changeLanguage(event.target.value)}>{supportedLanguages.map((language) => <option value={language} key={language}>{languageNames[language]}</option>)}</select></section>
      <p className="mentor-demo-note"><ShieldCheck size={15}/> {mt("common.demo")}</p>
    </div>;
    }
    function renderModal() {
        if (!modal)
            return null;
        const existingCourse = modal.type === "course" && modal.id ? courses.find((item) => item.id === modal.id) : undefined;
        const existingLesson = modal.type === "lesson" && modal.id ? lessons.find((item) => item.id === modal.id) : undefined;
        const existingMaterial = modal.type === "material" && modal.id ? materials.find((item) => item.id === modal.id) : undefined;
        const existingAssessment = (modal.type === "quiz" || modal.type === "assignment") && modal.id ? assessments.find((item) => item.id === modal.id) : undefined;
        const existingSession = modal.type === "session" && modal.id ? sessions.find((item) => item.id === modal.id) : undefined;
        const defaultText = (key, value) => key ? mt(key) : value || "";
        const isAssessment = modal.type === "quiz" || modal.type === "assignment";
        const title = modal.type === "course" ? (existingCourse ? mt("courses.edit") : mt("courses.new"))
            : modal.type === "lesson" ? mt("lessons.new")
                : modal.type === "material" ? mt("materials.new")
                    : isAssessment ? mt(modal.type === "quiz" ? "assessments.newQuiz" : "assessments.newAssignment")
                        : mt("sessions.new");
        return <div className="mentor-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget)
            closeModal(); }}><section className="mentor-modal" role="dialog" aria-modal="true" aria-labelledby="mentor-modal-title"><header><h2 id="mentor-modal-title">{title}</h2><button className="mentor-icon-action" onClick={closeModal} aria-label={mt("common.close")}><X size={18}/></button></header>
      <form className="mentor-form-grid" onSubmit={handleModalSubmit}>
        {modal.type === "course" && <><Field label={mt("common.title")}><input name="title" required defaultValue={existingCourse ? defaultText(existingCourse.titleKey, existingCourse.title) : ""}/></Field><Field label={mt("courses.category")}><select name="category" defaultValue={existingCourse?.category || "leadership"}>{["leadership", "technology", "academicSkills", "innovation", "health"].map((key) => <option key={key} value={key}>{mt(`categories.${key}`)}</option>)}</select></Field><Field label={mt("courses.department")}><select name="department" defaultValue={existingCourse?.department || "computerScience"}>{["computerScience", "publicHealth", "business", "engineering", "education"].map((key) => <option key={key} value={key}>{mt(`departments.${key}`)}</option>)}</select></Field><Field label={mt("courses.level")}><select name="level" defaultValue={existingCourse?.level || "beginner"}>{["beginner", "intermediate", "advanced"].map((key) => <option key={key} value={key}>{mt(`levels.${key}`)}</option>)}</select></Field><Field label={mt("courses.duration")}><input name="duration" required defaultValue={existingCourse ? (existingCourse.durationKey ? mt(existingCourse.durationKey) : existingCourse.duration) : ""} placeholder={mt("demo.durationSixWeeks")}/></Field><Field label={mt("courses.cover")} wide><input type="url" name="coverUrl" defaultValue={existingCourse?.coverUrl || ""}/></Field><Field label={mt("common.description")} wide><textarea name="description" rows={3} required defaultValue={existingCourse ? defaultText(existingCourse.descriptionKey, existingCourse.description) : ""}/></Field><Field label={mt("courses.objectives")} wide><textarea name="objectives" rows={3} defaultValue={existingCourse?.objectives.map(localizedText).join("\n") || ""}/></Field><Field label={mt("courses.prerequisites")} wide><textarea name="prerequisites" rows={2} defaultValue={existingCourse?.prerequisites || ""}/></Field><Field label={mt("courses.modules")} wide><textarea name="modules" rows={3} defaultValue={existingCourse?.modules.map(localizedText).join("\n") || ""}/></Field></>}
        {modal.type === "lesson" && <><Field label={mt("common.title")}><input name="title" required defaultValue={existingLesson ? defaultText(existingLesson.titleKey, existingLesson.title) : ""}/></Field><Field label={mt("common.course")}><select name="courseId" required defaultValue={existingLesson?.courseId || ""}>{authorizedCourses.map((course) => <option value={course.id} key={course.id}>{courseTitle(course)}</option>)}</select></Field><Field label={mt("lessons.chapter")}><input type="number" min="1" name="chapter" required defaultValue={existingLesson?.chapter || "1"}/></Field><Field label={mt("lessons.duration")}><input type="number" min="1" name="duration" required defaultValue={existingLesson?.duration || 10}/></Field><Field label={mt("lessons.videoUrl")}><input type="url" name="videoUrl" defaultValue={existingLesson?.videoUrl || ""} placeholder="https://"/></Field><Field label={mt("lessons.videoFile")}><input type="file" name="videoFile" accept="video/*"/></Field><Field label={mt("lessons.thumbnail")} wide><input type="url" name="thumbnailUrl" defaultValue={existingLesson?.thumbnailUrl || ""} placeholder="https://"/></Field><Field label={mt("common.description")} wide><textarea name="description" rows={3} defaultValue={existingLesson?.description || ""}/></Field></>}
        {modal.type === "material" && <><Field label={mt("common.title")}><input name="title" required defaultValue={existingMaterial ? (existingMaterial.titleKey ? mt(existingMaterial.titleKey) : existingMaterial.title) : ""}/></Field><Field label={mt("common.course")}><select name="courseId" required defaultValue={existingMaterial?.courseId || ""}>{authorizedCourses.map((course) => <option value={course.id} key={course.id}>{courseTitle(course)}</option>)}</select></Field><Field label={mt("materials.chooseFile")} wide><input type="file" name="file" accept="application/pdf,.pdf" required={!existingMaterial}/></Field><Field label={mt("common.description")} wide><textarea name="description" rows={3} defaultValue={existingMaterial ? localizedText(existingMaterial.description) : ""}/></Field>{existingMaterial && <input type="hidden" name="fileName" value={existingMaterial.fileName}/>}</>}
        {isAssessment && <><Field label={mt("common.title")}><input name="title" required defaultValue={existingAssessment ? localizedText(existingAssessment.title) : ""}/></Field><Field label={mt("common.course")}><select name="courseId" required defaultValue={existingAssessment?.courseId || ""}>{authorizedCourses.map((course) => <option value={course.id} key={course.id}>{courseTitle(course)}</option>)}</select></Field><Field label={mt("assessments.questionType")}><select name="questionType" defaultValue={existingAssessment?.questionType || (modal.type === "quiz" ? "multipleChoice" : "shortAnswer")}>{["multipleChoice", "trueFalse", "shortAnswer"].map((key) => <option key={key} value={key}>{mt(`questionTypes.${key}`)}</option>)}</select></Field><Field label={mt("assessments.marks")}><input type="number" name="marks" min="1" required defaultValue={existingAssessment?.marks || 20}/></Field><Field label={mt("common.deadline")}><input type="date" name="deadline" required defaultValue={existingAssessment?.deadline || "2027-01-08"}/></Field><Field label={mt("assessments.question")} wide><textarea name="question" required rows={2} defaultValue={existingAssessment ? localizedText(existingAssessment.question) : ""}/></Field><Field label={mt("assessments.options")} wide><textarea name="options" rows={2} defaultValue={existingAssessment?.options.map(localizedText).join("\n") || ""}/></Field><Field label={mt("assessments.instructions")} wide><textarea name="instructions" rows={2} defaultValue={existingAssessment ? localizedText(existingAssessment.instructions) : ""}/></Field></>}
        {modal.type === "session" && <><Field label={mt("common.student")}><select name="studentId" required defaultValue={existingSession?.studentId || ""}><option value="" disabled>{mt("students.title")}</option>{authorizedStudents.map((student) => <option value={student.id} key={student.id}>{student.name}</option>)}</select></Field><Field label={mt("sessions.meetingType")}><select name="type" defaultValue={existingSession?.type || "individual"}><option value="individual">{mt("sessions.individual")}</option><option value="group">{mt("sessions.group")}</option></select></Field><Field label={mt("common.topic")}><input name="topic" required defaultValue={existingSession ? localizedText(existingSession.topic) : ""}/></Field><Field label={mt("common.duration")}><input type="number" min="15" name="duration" defaultValue={existingSession?.duration || 45}/></Field><Field label={mt("common.date")}><input type="date" name="date" required defaultValue={existingSession?.date || "2026-12-23"}/></Field><Field label={mt("common.time")}><input type="time" name="time" required defaultValue={existingSession?.time || "10:00"}/></Field><Field label={mt("sessions.meetingDescription")} wide><textarea name="description" rows={2} defaultValue={existingSession?.description || ""}/></Field><Field label={mt("sessions.notes")} wide><textarea name="notes" rows={2} defaultValue={existingSession ? localizedText(existingSession.notes) : ""}/></Field></>}
        <div className="mentor-form-actions"><button className="button button-outline" type="button" onClick={closeModal}>{mt("common.cancel")}</button><button className="button button-outline" name="action" value="draft" type="submit">{mt("common.saveDraft")}</button><button className="button button-primary" name="action" value="submit" type="submit">{mt("common.submitReview")}</button></div>
        {(modal.type === "material" || modal.type === "lesson") && <p className="mentor-form-disclaimer">{mt("common.noStorage")}</p>}
      </form>
    </section></div>;
    }
    return <div className={`app-shell app-shell--mentor mentor-app-shell ${compactDisplay ? "compact-display" : ""}`}>
    {mobileNav && <button className="mobile-backdrop" aria-label={mt("common.close")} onClick={() => setMobileNav(false)}/>}
    <aside className={`sidebar sidebar-mentor ${mobileNav ? "sidebar-open" : ""}`}>
      <SafeherLogo onClick={() => navigate("dashboard")}/>
      <div className="workspace-switch"><span className="workspace-icon">M</span><span><b>{mt("nav.workspace")}</b><small>{universityLabel}</small></span></div>
      <nav className="side-nav" aria-label={mt("nav.workspace")}><span className="nav-caption">{mt("nav.workspace")}</span>{mentorNavigation.map(({ section, labelKey, icon: Icon }) => <button key={section} className={`nav-item ${activeSection === section ? "nav-active" : ""}`} onClick={() => navigate(section)}><Icon size={17} strokeWidth={1.8}/><span>{mt(labelKey)}</span>{section === "notifications" && unreadCount > 0 && <span className="nav-live-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-quote"><Sparkles size={16}/><p>{mt("common.scope")}</p><small>{mt("common.showingDemo")}</small></div><button className="nav-item signout-item" onClick={signOut}><LogOut size={17}/><span>{t("signOut")}</span></button><div className="sidebar-legal">SAFEHER · {t("slogan")}</div></div>
    </aside>
    <main className="main-area"><DashboardHeader role="mentor" pageTitle={pageTitle} search={search} setSearch={setSearch} notificationsOpen={notificationsOpen} setNotificationsOpen={setNotificationsOpen} userEmail={email} onHome={() => navigate("dashboard")} onProfile={() => navigate("profile")} onMobileMenu={() => setMobileNav(true)}/>
      <div className="page-content">{demoAccountStatus && demoAccountStatus !== "active" && <div className="account-demo-status" role="status">{mt("accountStatus.notice", { status: mt(`accountStatus.${demoAccountStatus}`) })}</div>}<div className="page-heading"><div><p className="eyebrow">{mt("profile.verified")}</p><h1>{pageTitle}</h1></div><span className="mentor-role-chip">{mt("profile.roleMentor")}</span></div>{page}</div>
      <footer className="app-footer"><span>© 2026 SAFEHER · {t("slogan")}</span><span className="footer-links"><button onClick={() => navigate("settings")}>{t("settings")}</button><button onClick={() => navigate("profile")}>{t("profile")}</button></span></footer>
    </main>
    {modal && renderModal()}
    {toast && <div className="toast-message" role="status">{toast}</div>}
  </div>;
}
function MentorSignIn({ onSubmit, onHome, message, busy, t, signInLabel }) {
    return <main className="mentor-auth-page"><section className="mentor-auth-card"><SafeherLogo className="mentor-auth-logo" onClick={onHome}/><span className="mentor-eyebrow">{t("nav.workspace")}</span><h1>{t("profile.title")}</h1><p>{t("overview.subtitle")}</p><form onSubmit={onSubmit} noValidate><Field label={t("form.email")}><input name="email" type="email" required autoComplete="email" placeholder="mentor@example.org"/></Field><Field label={t("form.password")}><input name="password" type="password" required autoComplete="current-password" placeholder={t("form.passwordHint")}/></Field>{message && <p className="form-error" role="alert">{message}</p>}<button className="button button-primary full-width" type="submit" disabled={busy}>{busy ? t("common.loading") : signInLabel} <ArrowRight size={15}/></button></form><p className="mentor-auth-demo"><ShieldCheck size={15}/> {t("profile.verification")}</p></section></main>;
}
function AccessDenied({ onSignOut, t }) {
    return <main className="mentor-auth-page"><section className="mentor-auth-card"><SafeherLogo className="mentor-auth-logo" onClick={onSignOut}/><span className="mentor-eyebrow">{t("nav.workspace")}</span><h1>{t("access.denied")}</h1><p>{t("access.body")}</p><button className="button button-primary full-width" onClick={onSignOut}>{t("access.switchAccount")}</button></section></main>;
}
function PageIntro({ eyebrow, title, description, action }) {
    return <div className="mentor-page-intro"><div><span className="mentor-eyebrow">{eyebrow}</span><h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <div className="mentor-page-action">{action}</div>}</div>;
}
function PanelHeading({ eyebrow, title, action, onAction }) {
    return <div className="mentor-panel-heading"><div><span className="mentor-eyebrow">{eyebrow}</span><h3>{title}</h3></div>{action && onAction && <button className="mentor-text-action" onClick={onAction}>{action} <ArrowRight size={14}/></button>}</div>;
}
function Field({ label, wide, children }) {
    return <label className={`mentor-field ${wide ? "wide" : ""}`}><span>{label}</span>{children}</label>;
}
function Avatar({ name, imageUrl }) {
    const initials = name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
    return <span className="avatar avatar-gold">{imageUrl ? <img className="profile-avatar-image" src={imageUrl} alt=""/> : initials}</span>;
}
function ProgressValue({ value }) {
    return <span className="mentor-progress-value"><span className="mentor-progress-track"><span style={{ width: `${value}%` }}/></span><b>{formatNumber(value)}%</b></span>;
}
function StatusBadge({ status, t }) {
    const translationKey = status === "upcoming" ? "sessions.upcoming"
        : status === "inProgress" ? "students.inProgress"
            : status === "notStarted" ? "students.notStarted"
                : `common.${status}`;
    return <span className={`mentor-status status-${status}`}>{t(translationKey)}</span>;
}
function EmptyState({ text }) {
    return <div className="mentor-empty-state"><Search size={22}/><p>{text}</p></div>;
}
function StudentDetail({ student, t, onClose, onMessage }) {
    return <div className="mentor-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget)
        onClose(); }}><section className="mentor-modal student-detail-modal" role="dialog" aria-modal="true"><header><h2>{t("students.viewProfile")}</h2><button className="mentor-icon-action" onClick={onClose} aria-label={t("common.close")}><X size={18}/></button></header><div className="mentor-profile-banner"><Avatar name={student.name}/><div><h2>{student.name}</h2><p>{student.university} · {t(student.departmentKey)} · {t("students.year", { year: formatNumber(student.year) })}</p></div></div><div className="mentor-student-metrics"><span>{t("overview.progress")}<strong>{formatNumber(student.progress)}%</strong></span><span>{t("progress.lessonCompletion")}<strong>{formatNumber(student.completedLessons)}/{formatNumber(student.totalLessons)}</strong></span><span>{t("progress.quizPerformance")}<strong>{formatNumber(student.quizAverage)}%</strong></span></div><p>{t(student.note)}</p><div className="mentor-form-actions"><button className="button button-outline" onClick={onClose}>{t("common.close")}</button><button className="button button-primary" onClick={onMessage}><MessageCircle size={15}/> {t("nav.messages")}</button></div></section></div>;
}
function SubmissionList({ assessment, students, onGrade, t }) {
    return <div className="mentor-submissions"><strong>{t("assessments.submissions")}</strong>{assessment.submissions.map((submission) => { const student = students.find((item) => item.id === submission.studentId); return <form className="mentor-submission-row" key={submission.id} onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); onGrade(submission.id, Number(data.get("score")) || 0, String(data.get("feedback") || "")); }}><span>{student?.name || t("common.student")}</span><span>{formatDate(submission.submittedAt, { month: "short", day: "numeric" })}</span><input name="score" type="number" min="0" max={assessment.marks} defaultValue={submission.score ?? ""} placeholder={t("assessments.score")} aria-label={t("assessments.score")}/><input name="feedback" defaultValue={submission.feedback} placeholder={t("assessments.feedback")} aria-label={t("assessments.feedback")}/><button className="mentor-icon-action" type="submit" aria-label={t("common.save")}><Check size={16}/></button></form>; })}<p className="mentor-form-disclaimer">{t("assessments.demoGrade")}</p></div>;
}
function Preference({ label, checked, onChange }) {
    return <div className="mentor-preference"><span>{label}</span><button className={`mentor-toggle ${checked ? "on" : ""}`} aria-label={label} aria-pressed={checked} onClick={() => onChange(!checked)}><i /></button></div>;
}
function BellIcon() {
    return <span className="mentor-bell"><CalendarDays size={16}/></span>;
}
function formatFileSize(bytes) {
    if (bytes < 1024)
        return `${formatNumber(bytes)} B`;
    if (bytes < 1024 * 1024)
        return `${formatNumber(bytes / 1024, { maximumFractionDigits: 1 })} KB`;
    return `${formatNumber(bytes / (1024 * 1024), { maximumFractionDigits: 1 })} MB`;
}
