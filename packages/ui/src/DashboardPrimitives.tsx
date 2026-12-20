import {
  ArrowRight, ArrowUpRight, Bookmark, BookOpen, BriefcaseBusiness, GraduationCap, Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate, formatNumber } from "@safeher/i18n";
import { courses, opportunities } from "./data";
import type { Pillar } from "@safeher/types";

export function StatCard({ label, value, note, icon: Icon, trend }: {
  label: string;
  value: string;
  note: string;
  icon: typeof BookOpen;
  trend: string;
}) {
  return <div className="stat-card"><span className="stat-icon"><Icon size={18} /></span><div className="stat-copy"><small>{label}</small><strong>{value}</strong><span>{note}</span></div><span className="stat-trend"><ArrowUpRight size={12} />{trend}</span></div>;
}

export function SectionHeading({ eyebrow, title, action, onAction }: {
  eyebrow?: string;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return <div className="section-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2></div>{action && <button className="text-button" onClick={onAction}>{action} <ArrowRight size={15} /></button>}</div>;
}

export function OpportunityStrip({ go, saved, toggleSaved }: {
  go: (path: string) => void;
  saved: string[];
  toggleSaved: (title: string) => void;
}) {
  const { t } = useTranslation();
  const item = opportunities[0];
  return <section className="opportunity-feature"><div className="opportunity-feature-icon"><GraduationCap size={24} /></div><div className="opportunity-feature-copy"><span className="eyebrow">{t("shareOpportunity")}</span><h3>{t(item.titleKey)}</h3><p>{item.organization} <span>·</span> {t("deadline")} {formatDate(item.deadline, { month: "short", day: "numeric", year: "numeric" })}</p></div><button className={`bookmark-button ${saved.includes(item.titleKey) ? "bookmark-saved" : ""}`} aria-label={t("saveOpportunity")} onClick={() => toggleSaved(item.titleKey)}><Bookmark size={18} fill={saved.includes(item.titleKey) ? "currentColor" : "none"} /></button><button className="button button-primary" onClick={() => go("/opportunities")}>{t("learnMore")} <ArrowRight size={15} /></button></section>;
}

export function DashboardPillarCard({ pillar, index, go }: {
  pillar: Pillar;
  index: number;
  go: (path: string) => void;
}) {
  const { t } = useTranslation();
  const Icon = pillar.icon;
  return <button className={`pillar-card pillar-${pillar.color}`} onClick={() => go(`/${pillar.id}`)}>
    <span className="pillar-icon"><Icon size={21} /></span><span className="pillar-number">0{index + 1}</span>
    <h3>{t(pillar.titleKey)}</h3><p>{t(pillar.descriptionKey)}</p>
    <span className="pillar-card-foot"><span>{t(pillar.metricKey)}</span><ArrowUpRight size={16} /></span>
  </button>;
}

export function CourseProgressList({ go }: { go: (path: string) => void }) {
  const { t } = useTranslation();
  const activeCourses = courses.filter((course) => course.progress > 0).slice(0, 2);
  if (!activeCourses.length) {
    return <div className="empty-learning-state"><p>{t("noActiveCourses")}</p><button className="text-button" onClick={() => go("/academic")}>{t("browseCourses")} <ArrowRight size={15} /></button></div>;
  }
  return <div className="course-list">{activeCourses.map((course) => <div className="course-row" key={course.titleKey}>
    <div className={`course-icon course-${course.color}`}><BookOpen size={19} /></div><div className="course-info"><strong>{t(course.titleKey)}</strong><small>{t(course.categoryKey)} · {t("withMentor", { mentor: course.mentor })}</small><div className="progress-track" role="progressbar" aria-label={t("courseProgress", { course: t(course.titleKey) })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={course.progress}><span style={{ width: `${course.progress}%` }} /></div></div><b className="progress-label">{formatNumber(course.progress)}%</b><button className="round-arrow" aria-label={t("continueCourse", { course: t(course.titleKey) })} onClick={() => go(`/academic?course=${encodeURIComponent(course.titleKey)}`)}><ArrowRight size={16} /></button>
  </div>)}</div>;
}

export function OpportunityIcon({ type }: { type: string }) {
  if (type === "Scholarship" || type === "scholarship") return <GraduationCap size={21} />;
  if (type === "Fellowship" || type === "fellowship") return <Sparkles size={20} />;
  return <BriefcaseBusiness size={20} />;
}
