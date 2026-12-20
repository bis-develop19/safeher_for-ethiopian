import {
  ArrowRight, BookOpen, CalendarDays, Clock3, MoreHorizontal, Plus, Sparkles, Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { mentorStudents } from "@safeher/ui/data";
import { SectionHeading, StatCard } from "@safeher/ui/primitives";
import { formatDate, formatNumber, formatTime } from "@safeher/i18n";
import type { DashboardHomeProps } from "@safeher/types";

export function MentorDashboard({ go, openModal, showToast }: DashboardHomeProps) {
  const { t } = useTranslation();
  return <div className="page-stack">
    <section className="mentor-welcome"><div><span className="welcome-kicker">{t("mentorWelcomeEyebrow")}</span><h2>{t("mentorWelcomeTitle")}</h2><p>{t("mentorWelcomeDesc")}</p></div><button className="button button-gold" onClick={() => openModal("new-session")}><Plus size={16} /> {t("scheduleSession")}</button></section>
    <section className="stat-grid staff-stats"><StatCard label={t("studentsSupported")} value={formatNumber(24)} note={t("acrossLearningPaths", { count: formatNumber(6) })} icon={Users} trend={`+${formatNumber(3)}`} /><StatCard label={t("sessionsThisMonth")} value={formatNumber(18)} note={t("upcomingThisWeek", { count: formatNumber(4) })} icon={CalendarDays} trend={`+${formatNumber(12)}%`} /><StatCard label={t("averageProgress")} value={`${formatNumber(78)}%`} note={t("acrossYourStudents")} icon={Sparkles} trend={`+${formatNumber(8)}%`} /></section>
    <div className="two-column-layout mentor-panels">
      <section className="panel"><SectionHeading eyebrow={t("yourCommunity")} title={t("studentsYouSupport")} action={t("viewAll")} onAction={() => go("/students")} /><div className="student-list">{mentorStudents.map((student) => <div className="student-row" key={student.name}><span className={`avatar avatar-${student.tone}`}>{student.initials}</span><div className="student-info"><strong>{student.name}</strong><small>{t(student.focusKey)}</small></div><div className="student-progress"><span className="progress-track"><span style={{ width: `${student.progress}%` }} /></span><small>{formatNumber(student.progress)}%</small></div><button className="round-arrow" aria-label={t("viewStudent", { name: student.name })} onClick={() => go("/students")}><ArrowRight size={16} /></button></div>)}</div></section>
      <section className="panel session-panel"><SectionHeading eyebrow={t("calendarEyebrow")} title={t("comingUp")} action={t("viewSessions")} onAction={() => go("/sessions")} />{mentorStudents.slice(0, 2).map((student, index) => <div className="session-row" key={student.name}><span className={`session-date date-${index}`}><b>{formatDate(student.nextAt, { day: "numeric" })}</b><small>{formatDate(student.nextAt, { month: "short" }).toUpperCase()}</small></span><div><strong>{student.name}</strong><small>{t(index === 0 ? "academicCheckin" : "careerPlanning")}</small><span className="session-time"><Clock3 size={13} /> {formatTime(student.nextAt)} · {t("sessionDuration", { count: 45, formattedCount: formatNumber(45) })}</span></div><button className="icon-button small-icon" aria-label={t("sessionDetailsFor", { name: student.name })} onClick={() => showToast(t("sessionDetailsFor", { name: student.name }))}><MoreHorizontal size={17} /></button></div>)}<button className="button button-outline full-width" onClick={() => openModal("new-session")}><Plus size={15} /> {t("addSession")}</button></section>
    </div>
    <section className="panel mentor-resource-panel"><div className="resource-symbol"><BookOpen size={22} /></div><div><span className="eyebrow">{t("shareKnowledge")}</span><h3>{t("mentorResourceTitle")}</h3><p>{t("mentorResourceDesc")}</p></div><button className="button button-primary" onClick={() => openModal("new-material")}>{t("addMaterial")} <ArrowRight size={15} /></button></section>
  </div>;
}
