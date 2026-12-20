import { useEffect, useState } from "react";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BriefcaseBusiness, ChevronDown, GraduationCap,
  HeartHandshake, ShieldCheck, Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { barValues } from "@safeher/ui/data";
import { SectionHeading, StatCard } from "@safeher/ui/primitives";
import { formatDate, formatNumber } from "@safeher/i18n";
import type { DashboardHomeProps } from "@safeher/types";
import { AccountManagement } from "../../../apps/admin/src/AccountManagement";
import { ProtectionManagement } from "../../../apps/admin/src/ProtectionManagement";
import { ScholarshipManagement } from "../../../apps/admin/src/ScholarshipManagement";
import { getAdminModule } from "../../../apps/admin/src/admin-navigation";
import { currentRoute } from "@safeher/utils";

export function AdminDashboard({ go, showToast }: DashboardHomeProps) {
  const { t } = useTranslation();
  const route = currentRoute();
  const [adminModule, setAdminModule] = useState(getAdminModule);
  useEffect(() => {
    const sync = () => setAdminModule(getAdminModule());
    window.addEventListener("popstate", sync);
    window.addEventListener("safeher:admin-module-change", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("safeher:admin-module-change", sync);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle("admin-module-route", adminModule !== null || route === "/protect" || route === "/opportunities");
    return () => document.body.classList.remove("admin-module-route");
  }, [adminModule, route]);
  const isAdmin = window.sessionStorage.getItem("safeher-demo-role") === "admin";
  if (!isAdmin) return <section className="panel admin-access-denied"><h2>Admin access required</h2><p>This workspace is available to signed-in Admin users only.</p></section>;
  if (route === "/protect") return <ProtectionManagement showToast={showToast} />;
  if (route === "/opportunities" || adminModule === "scholarships") return <ScholarshipManagement showToast={showToast} />;
  if (adminModule === "users") return <AccountManagement role="user" showToast={showToast} />;
  if (adminModule === "mentors") return <AccountManagement role="mentor" showToast={showToast} />;

  return <div className="page-stack">
    <section className="admin-welcome"><div><span className="welcome-kicker">{t("adminWelcomeEyebrow")}</span><h2>{t("adminWelcomeTitle")}</h2><p>{t("adminWelcomeDesc")}</p></div><button className="button button-ghost-light" onClick={() => showToast(t("impactReportPrepared"))}>{t("exportReport")} <ArrowDownRight size={16} /></button></section>
    <section className="stat-grid admin-stats"><StatCard label={t("activeLearners")} value={formatNumber(12840)} note={t("acrossInstitutions", { count: formatNumber(48) })} icon={Users} trend={`+${formatNumber(18.6, { maximumFractionDigits: 1 })}%`} /><StatCard label={t("verifiedMentors")} value={formatNumber(1206)} note={t("acrossRegions", { count: formatNumber(9) })} icon={HeartHandshake} trend={`+${formatNumber(11.2, { maximumFractionDigits: 1 })}%`} /><StatCard label={t("applications")} value={formatNumber(3492)} note={t("thisAcademicYear")} icon={BriefcaseBusiness} trend={`+${formatNumber(24.8, { maximumFractionDigits: 1 })}%`} /><StatCard label={t("activeCases")} value="—" note={t("privateSupportWorkflows")} icon={ShieldCheck} trend={t("private")} /></section>
    <div className="admin-chart-grid">
      <section className="panel chart-panel"><div className="chart-header"><div><span className="eyebrow">{t("communityMomentum")}</span><h3>{t("monthlyGrowth")}</h3></div><button className="select-button" onClick={() => showToast(t("showLast12Months"))}>{t("last12Months")} <ChevronDown size={14} /></button></div><div className="chart-legend"><span><i className="legend-dot gold-dot" /> {t("activeLearners")}</span><span><i className="legend-dot lilac-dot" /> {t("newRegistrations")}</span></div><div className="bar-chart">{barValues.map((value, index) => <div className="bar-group" key={index}><div className="bar-pair"><span className="bar bar-primary" style={{ height: `${value}%` }} /><span className="bar bar-secondary" style={{ height: `${Math.max(14, value - 24)}%` }} /></div><small>{formatDate(new Date(2026, index, 1), { month: "short" })}</small></div>)}</div><div className="chart-footnote"><span><ArrowUpRight size={14} /> {t("growthPercent", { value: formatNumber(18.6, { maximumFractionDigits: 1 }) })}</span> {t("comparedPreviousYear")}</div></section>
      <section className="panel programs-panel"><SectionHeading eyebrow={t("programHealth")} title={t("acrossPillars")} /><div className="program-item"><span className="program-dot program-gold" /><div><strong>{t("academic")}</strong><small>{t("activeLearnersCount", { count: formatNumber(4280) })}</small></div><b>{formatNumber(84)}%</b></div><div className="program-item"><span className="program-dot program-rose" /><div><strong>{t("protect")}</strong><small>{t("referralNetworkActive")}</small></div><b>{formatNumber(92)}%</b></div><div className="program-item"><span className="program-dot program-blue" /><div><strong>{t("opportunities")}</strong><small>{t("applicationsSupported", { count: formatNumber(862) })}</small></div><b>{formatNumber(71)}%</b></div><div className="program-item"><span className="program-dot program-green" /><div><strong>{t("innovation")}</strong><small>{t("ideasInLab", { count: formatNumber(126) })}</small></div><b>{formatNumber(63)}%</b></div><button className="text-button" onClick={() => go("/opportunities")}>{t("viewProgramAnalytics")} <ArrowRight size={15} /></button></section>
    </div>
    <section className="panel admin-table-panel"><SectionHeading eyebrow={t("platformOperations")} title={t("recentActivityTitle")} action={t("manageMembers")} onAction={() => go("/students")} /><div className="table-scroll"><table><thead><tr><th>{t("memberColumn")}</th><th>{t("institutionColumn")}</th><th>{t("activityColumn")}</th><th>{t("statusColumn")}</th><th>{t("dateColumn")}</th></tr></thead><tbody>{[
      ["MA", "Mekdes A.", "Addis Ababa University", "mentorApplication", "underReview", "today", "2026-12-19"],
      ["HT", "Hana T.", "Bahir Dar University", "scholarshipApplication", "approved", "yesterday", "2026-12-18"],
      ["SK", "Selam K.", "Hawassa University", "learningPathway", "inProgress", "dec17", "2026-12-17"],
    ].map(([initials, name, institution, activity, status, dateKey, isoDate]) => <tr key={name}><td><span className="table-member"><span className="avatar avatar-lilac">{initials}</span><strong>{name}</strong></span></td><td>{institution}</td><td>{t(activity)}</td><td><span className={`status-pill status-${status === "approved" ? "approved" : status === "underReview" ? "review" : "progress"}`}>{t(status)}</span></td><td>{dateKey === "today" || dateKey === "yesterday" ? t(dateKey) : formatDate(isoDate, { month: "short", day: "numeric" })}</td></tr>)}</tbody></table></div></section>
    <section className="admin-quick-actions"><button onClick={() => go("/students")}><Users size={18} /><span>{t("manageMembers")}</span><ArrowRight size={15} /></button><button onClick={() => go("/institutions")}><GraduationCap size={18} /><span>{t("institutionsTitle")}</span><ArrowRight size={15} /></button><button onClick={() => go("/opportunities")}><BriefcaseBusiness size={18} /><span>{t("opportunitiesTitle")}</span><ArrowRight size={15} /></button></section>
  </div>;
}
